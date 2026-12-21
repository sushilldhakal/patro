//! What backs a tree up: photos, documents and sources; and who the living people in it are.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use tokio_postgres::{Row, Transaction};

use super::{
    media::{FileType, MAX_BYTES, without_metadata},
    notify::{Audience, Notice, waiting},
    store::{
        Member, Role, from_text, limited, load, lock, member, not_allowed, not_found, this_year,
        to_text,
    },
    tree::{Facts, MARKED, Mark, RuleError, Tree},
};
use crate::{
    AccountError, Accounts,
    db::{iso_z, new_id, ts},
};

/// Most files a tree may hold.
const MAX_FILES: i64 = 2_000;
/// Most files one member may have waiting.
const MAX_WAITING: i64 = 50;
/// Stored bytes one tree may hold, and one uploader across all trees.
const TREE_BYTES: i64 = 1 << 30;
const USER_BYTES: i64 = 2 << 30;
const SOURCE_KINDS: [&str; 6] = ["banshabali", "book", "record", "photo", "oral", "other"];
/// Someone younger has no profile of their own.
const CLAIM_AGE: i16 = 18;

/// A file to keep.
#[derive(Debug, Clone, Deserialize)]
pub struct NewMedia {
    /// Who it shows or is about.
    pub person: Option<String>,
    /// `portrait` (the person's picture), `photo` or `document`.
    pub kind: String,
    /// What it is.
    #[serde(default)]
    pub title: String,
    /// A public contributor's name.
    #[serde(default)]
    pub my_name: String,
}

/// A source to record.
#[derive(Debug, Clone, Deserialize)]
pub struct NewSource {
    /// Who it is about.
    pub person: String,
    /// What it supports: keys of [`MARKED`], or `person` for everything about them.
    pub fields: Vec<String>,
    /// One of the kinds.
    pub kind: String,
    /// Its title.
    pub title: String,
    /// Page, author, shelf mark.
    #[serde(default)]
    pub reference: String,
    /// What it says, or who told it.
    #[serde(default)]
    pub note: String,
    /// A file of it, already kept.
    #[serde(default)]
    pub media: Option<String>,
    /// A public contributor's name.
    #[serde(default)]
    pub my_name: String,
}

/// A living person's own details, theirs to keep.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct PrivateDetails {
    /// Phone number.
    pub phone: String,
    /// Email address.
    pub email: String,
    /// Address.
    pub address: String,
    /// Blood group.
    pub blood_group: String,
    /// Whether family members see them.
    pub shared: bool,
}

/// What a reviewer decides about a waiting file, source or claim.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Answer {
    /// Yes.
    Approve,
    /// No.
    Reject,
}

impl Answer {
    const fn status(self) -> &'static str {
        match self {
            Self::Approve => "approved",
            Self::Reject => "rejected",
        }
    }
}

fn rule(code: &str) -> AccountError {
    AccountError::Unprocessable(code.to_owned())
}

/// Refuses a file of `size` bytes the tree or the uploader has no room for: file count, files
/// waiting for review, and stored bytes (per tree and per uploader across trees).
async fn room(
    tx: &Transaction<'_>,
    tree: &str,
    user: &str,
    role: Role,
    size: i32,
) -> Result<(), AccountError> {
    let row = tx
        .query_one(
            "SELECT count(*),
                    count(*) FILTER (WHERE user_id = $2 AND status = 'pending'),
                    COALESCE(sum(bytes), 0)::BIGINT,
                    (SELECT COALESCE(sum(bytes), 0)::BIGINT FROM family_media WHERE user_id = $2)
             FROM family_media WHERE tree_id = $1",
            &[&tree, &user],
        )
        .await?;
    let size = i64::from(size);
    if row.get::<_, i64>(0) >= MAX_FILES
        || (role != Role::Owner && row.get::<_, i64>(1) >= MAX_WAITING)
        || row.get::<_, i64>(2) + size > TREE_BYTES
        || row.get::<_, i64>(3) + size > USER_BYTES
    {
        return Err(rule("too_many_files"));
    }
    Ok(())
}

/// The caller, able to send something about `person` (who must be in the tree and seen by them).
async fn sender(
    tx: &Transaction<'_>,
    tree: &str,
    user: &str,
    person: Option<&str>,
    my_name: &str,
) -> Result<Member, AccountError> {
    lock(tx, tree).await?;
    let mut me = member(tx, tree, user).await?;
    if matches!(me.role, Role::Viewer | Role::Linked) {
        return Err(not_allowed());
    }
    let data = load(tx, tree).await?;
    if let Some(id) = person {
        let p = data.people.get(id).ok_or(RuleError::PersonMissing)?;
        if !me.role.family() && p.facts.living(this_year()) {
            return Err(not_allowed());
        }
    }
    if me.role == Role::Guest {
        me.name = super::store::person_name(my_name)?;
    }
    Ok(me)
}

/// Refuses a fact newly marked verified without an approved source for it.
pub(super) async fn check_marks(
    tx: &Transaction<'_>,
    tree: &str,
    data: &Tree,
    person: &str,
    facts: &Facts,
) -> Result<(), AccountError> {
    let before = data.people.get(person).map(|p| &p.facts.marks);
    for (field, mark) in &facts.marks {
        if *mark != Mark::Verified || before.and_then(|b| b.get(field)) == Some(&Mark::Verified) {
            continue;
        }
        let supported: bool = tx
            .query_one(
                "SELECT EXISTS (SELECT 1 FROM family_source_links k JOIN family_sources s ON s.id = k.source_id
                 WHERE s.tree_id = $1 AND s.status = 'approved' AND k.person_id = $2 AND k.field IN ($3, 'person'))",
                &[&tree, &person, field],
            )
            .await?
            .get(0);
        if !supported {
            return Err(rule("source_needed"));
        }
    }
    Ok(())
}

/// How many files and sources wait for this reviewer.
pub(super) async fn waiting_count(
    tx: &Transaction<'_>,
    tree: &str,
    me: &Member,
    user: &str,
) -> Result<i64, AccountError> {
    let reviews = me.role.reviews();
    Ok(tx
        .query_one(
            "SELECT (SELECT count(*) FROM family_media WHERE tree_id = $1 AND status = 'pending' AND ($2 OR user_id = $3))
                  + (SELECT count(*) FROM family_sources WHERE tree_id = $1 AND status = 'pending' AND ($2 OR user_id = $3))",
            &[&tree, &reviews, &user],
        )
        .await?
        .get(0))
}

/// Claims waiting: all of them for reviewers, one's own for a member.
pub(super) async fn claims_out(
    tx: &Transaction<'_>,
    tree: &str,
    me: &Member,
    user: &str,
) -> Result<Value, AccountError> {
    if !me.role.family() {
        return Ok(json!([]));
    }
    let reviews = me.role.reviews();
    Ok(tx
        .query(
            "SELECT c.id, c.person_id, c.note, m.name, c.user_id FROM family_claims c
             JOIN family_members m ON m.tree_id = c.tree_id AND m.user_id = c.user_id
             WHERE c.tree_id = $1 AND c.status = 'pending' AND ($2 OR c.user_id = $3) ORDER BY c.created_at",
            &[&tree, &reviews, &user],
        )
        .await?
        .iter()
        .map(|r| {
            json!({
                "id": r.get::<_, String>(0),
                "person": r.get::<_, String>(1),
                "note": r.get::<_, String>(2),
                "by": r.get::<_, String>(3),
                "mine": r.get::<_, String>(4) == user,
            })
        })
        .collect())
}

/// Takes out everything kept about a person who is erased.
pub(super) async fn forget(
    tx: &Transaction<'_>,
    tree: &str,
    person: &str,
) -> Result<(), AccountError> {
    for table in ["family_media", "family_private", "family_claims"] {
        tx.execute(
            &format!("DELETE FROM {table} WHERE tree_id = $1 AND person_id = $2"),
            &[&tree, &person],
        )
        .await?;
    }
    tx.execute(
        "DELETE FROM family_sources WHERE tree_id = $1 AND id IN (SELECT source_id FROM family_source_links WHERE person_id = $2)",
        &[&tree, &person],
    )
    .await?;
    Ok(())
}

impl Accounts {
    /// Each person's latest approved portrait. An outsider gets none of a living person.
    pub(super) async fn portraits(
        &self,
        tx: &Transaction<'_>,
        tree: &str,
        me: &Member,
        data: &Tree,
    ) -> Result<BTreeMap<String, String>, AccountError> {
        let year = this_year();
        Ok(tx
            .query(
                "SELECT DISTINCT ON (person_id) person_id, id FROM family_media
                 WHERE tree_id = $1 AND kind = 'portrait' AND status = 'approved' AND person_id IS NOT NULL
                 ORDER BY person_id, created_at DESC",
                &[&tree],
            )
            .await?
            .iter()
            .map(|r| (r.get::<_, String>(0), r.get::<_, String>(1)))
            .filter(|(person, _)| {
                data.people
                    .get(person)
                    .is_some_and(|p| me.role.family() || !p.facts.living(year))
            })
            .map(|(person, media)| (person, self.media_link(&media)))
            .collect())
    }

    /// Keeps a file, without the place and device a phone writes into it.
    ///
    /// # Errors
    ///
    /// Not allowed (403); too big, too many or not a JPEG, PNG or PDF (422); no storage (503); or
    /// the database or storage failed.
    pub async fn add_family_media(
        &self,
        user: &str,
        tree: &str,
        new: &NewMedia,
        bytes: Vec<u8>,
    ) -> Result<Value, AccountError> {
        let storage = self
            .family_storage()
            .ok_or_else(|| AccountError::Provider {
                message: "storage_off".to_owned(),
                not_configured: true,
            })?;
        if bytes.len() > MAX_BYTES {
            return Err(rule("file_too_big"));
        }
        let kind = FileType::of(&bytes).ok_or_else(|| rule("file_type"))?;
        let portrait = new.kind == "portrait";
        if !matches!(new.kind.as_str(), "portrait" | "photo" | "document")
            || (portrait && (!kind.is_picture() || new.person.is_none()))
        {
            return Err(rule("file_type"));
        }
        let title = limited(&new.title, 200)?;
        let clean = without_metadata(kind, &bytes).ok_or_else(|| rule("file_type"))?;
        let size = i32::try_from(clean.len()).map_err(|_| rule("file_too_big"))?;
        let id = new_id();
        let key = format!("family/{tree}/{id}");
        let mut c = self.client().await?;
        // Rights first, then the upload, then the row: a refused file is never kept, and a kept
        // file whose row fails is deleted again.
        {
            let tx = c.transaction().await?;
            let me = sender(&tx, tree, user, new.person.as_deref(), &new.my_name).await?;
            room(&tx, tree, user, me.role, size).await?;
        }
        storage.put(self.http(), &key, clean).await?;
        let kept = async {
            let tx = c.transaction().await?;
            // Uploads to one tree take turns from here to commit, so each recounts what the
            // others kept: the check before the upload only spares a refused file the trip.
            tx.execute("SELECT 1 FROM family_trees WHERE id = $1 FOR UPDATE", &[&tree])
                .await?;
            let me = sender(&tx, tree, user, new.person.as_deref(), &new.my_name).await?;
            room(&tx, tree, user, me.role, size).await?;
            let direct = me.role == Role::Owner || me.person == new.person && me.person.is_some();
            let first = !direct && Self::first_waiting(&tx, tree).await?;
            let status = if direct { "approved" } else { "pending" };
            tx.execute(
                "INSERT INTO family_media (id, tree_id, person_id, user_id, user_name, kind, title, object_key, content_type, bytes, status)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
                &[&id, &tree, &new.person, &user, &me.name, &new.kind, &title, &key, &kind.mime(), &size, &status],
            )
            .await?;
            tx.commit().await?;
            Ok::<_, AccountError>((first, status))
        }
        .await;
        match kept {
            Ok((first, status)) => {
                if first {
                    waiting(self, tree, user);
                }
                Ok(json!({ "id": id, "status": status }))
            }
            Err(e) => {
                storage.delete(self.http(), &key).await?;
                Err(e)
            }
        }
    }

    /// A kept file's type and bytes, for a link already checked.
    ///
    /// # Errors
    ///
    /// Deleted (404), or the storage failed.
    pub async fn family_media_file(&self, media: &str) -> Result<(String, Vec<u8>), AccountError> {
        let c = self.client().await?;
        let row = c
            .query_opt(
                "SELECT content_type, object_key FROM family_media WHERE id = $1",
                &[&media],
            )
            .await?
            .ok_or_else(not_found)?;
        drop(c);
        let storage = self.family_storage().ok_or_else(not_found)?;
        let bytes = storage.get(self.http(), &row.get::<_, String>(1)).await?;
        Ok((row.get(0), bytes))
    }

    /// Deletes the objects of rows that are gone. One that fails stays listed for the next sweep.
    pub async fn sweep_media(&self) {
        let run = async {
            let Some(storage) = self.family_storage() else {
                return Ok::<_, AccountError>(());
            };
            let c = self.client().await?;
            for row in c
                .query("SELECT object_key FROM family_media_gone LIMIT 500", &[])
                .await?
            {
                let key: String = row.get(0);
                storage.delete(self.http(), &key).await?;
                c.execute(
                    "DELETE FROM family_media_gone WHERE object_key = $1",
                    &[&key],
                )
                .await?;
            }
            Ok(())
        };
        if let Err(e) = run.await {
            tracing::warn!(error = %e, "family media not swept");
        }
    }

    /// A tree's files and sources: the approved ones, one's own, and all of them for reviewers.
    ///
    /// # Errors
    ///
    /// Not a member, nor a public or connected tree (404), or the database failed.
    pub async fn family_evidence(&self, user: &str, tree: &str) -> Result<Value, AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = member(&tx, tree, user).await?;
        self.evidence_out(&tx, tree, &me, user).await
    }

    pub(super) async fn evidence_out(
        &self,
        tx: &Transaction<'_>,
        tree: &str,
        me: &Member,
        user: &str,
    ) -> Result<Value, AccountError> {
        let data = load(tx, tree).await?;
        let year = this_year();
        let seen = |person: Option<&str>| {
            me.role.family()
                || person
                    .is_some_and(|id| data.people.get(id).is_some_and(|p| !p.facts.living(year)))
        };
        let reviews = me.role.reviews();
        let media: Vec<Value> = tx
            .query(
                "SELECT id, person_id, user_name, kind, title, content_type, status, created_at, user_id FROM family_media
                 WHERE tree_id = $1 AND (status = 'approved' OR user_id = $3 OR ($2 AND status = 'pending')) ORDER BY created_at DESC",
                &[&tree, &reviews, &user],
            )
            .await?
            .iter()
            .filter(|r| mine(r, 8, user) || seen(r.get::<_, Option<&str>>(1)))
            .map(|r| {
                json!({
                    "id": r.get::<_, String>(0),
                    "person": r.get::<_, Option<String>>(1),
                    "by": r.get::<_, String>(2),
                    "kind": r.get::<_, String>(3),
                    "title": r.get::<_, String>(4),
                    "type": r.get::<_, String>(5),
                    "status": r.get::<_, String>(6),
                    "created_at": iso_z(ts(r.get(7))),
                    "mine": mine(r, 8, user),
                    "url": self.media_link(&r.get::<_, String>(0)),
                })
            })
            .collect();
        let sources: Vec<Value> = tx
            .query(
                "SELECT s.id, s.user_name, s.kind, s.title, s.reference, s.note, s.media_id, s.status, s.created_at, s.user_id,
                        min(k.person_id), array_agg(k.field ORDER BY k.field)
                 FROM family_sources s JOIN family_source_links k ON k.source_id = s.id
                 WHERE s.tree_id = $1 AND (s.status = 'approved' OR s.user_id = $3 OR ($2 AND s.status = 'pending'))
                 GROUP BY s.id ORDER BY s.created_at DESC",
                &[&tree, &reviews, &user],
            )
            .await?
            .iter()
            .filter(|r| mine(r, 9, user) || seen(Some(r.get::<_, &str>(10))))
            .map(|r| {
                json!({
                    "id": r.get::<_, String>(0),
                    "by": r.get::<_, String>(1),
                    "kind": r.get::<_, String>(2),
                    "title": r.get::<_, String>(3),
                    "reference": r.get::<_, String>(4),
                    "note": r.get::<_, String>(5),
                    "media": r.get::<_, Option<String>>(6),
                    "status": r.get::<_, String>(7),
                    "created_at": iso_z(ts(r.get(8))),
                    "mine": mine(r, 9, user),
                    "person": r.get::<_, String>(10),
                    "fields": r.get::<_, Vec<String>>(11),
                })
            })
            .collect();
        Ok(json!({ "media": media, "sources": sources }))
    }

    /// Records a source for one or more facts about a person.
    ///
    /// # Errors
    ///
    /// Not allowed (403), an unknown kind or fact (422), or the database failed.
    pub async fn add_family_source(
        &self,
        user: &str,
        tree: &str,
        new: &NewSource,
    ) -> Result<Value, AccountError> {
        let title = limited(&new.title, 200)?;
        if title.is_empty() {
            return Err(RuleError::NameRequired.into());
        }
        let reference = limited(&new.reference, 300)?;
        let note = limited(&new.note, 2000)?;
        let known = |f: &String| f == "person" || MARKED.contains(&f.as_str());
        if new.fields.is_empty()
            || !new.fields.iter().all(known)
            || !SOURCE_KINDS.contains(&new.kind.as_str())
        {
            return Err(rule("invalid_request"));
        }
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = sender(&tx, tree, user, Some(&new.person), &new.my_name).await?;
        if let Some(media) = &new.media {
            let here: bool = tx
                .query_one(
                    "SELECT EXISTS (SELECT 1 FROM family_media WHERE id = $1 AND tree_id = $2)",
                    &[media, &tree],
                )
                .await?
                .get(0);
            if !here {
                return Err(rule("invalid_request"));
            }
        }
        let pending: i64 = tx
            .query_one(
                "SELECT count(*) FROM family_sources WHERE tree_id = $1 AND user_id = $2 AND status = 'pending'",
                &[&tree, &user],
            )
            .await?
            .get(0);
        let direct = me.role == Role::Owner;
        if !direct && pending >= MAX_WAITING {
            return Err(AccountError::TooManyRequests);
        }
        let first = !direct && Self::first_waiting(&tx, tree).await?;
        let status = if direct { "approved" } else { "pending" };
        let id = new_id();
        tx.execute(
            "INSERT INTO family_sources (id, tree_id, user_id, user_name, kind, title, reference, note, media_id, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)",
            &[&id, &tree, &user, &me.name, &new.kind, &title, &reference, &note, &new.media, &status],
        )
        .await?;
        for field in &new.fields {
            tx.execute(
                "INSERT INTO family_source_links (source_id, person_id, field) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING",
                &[&id, &new.person, field],
            )
            .await?;
        }
        tx.commit().await?;
        if first {
            waiting(self, tree, user);
        }
        Ok(json!({ "id": id, "status": status }))
    }

    /// Answers a waiting file (`media`) or source (`sources`).
    ///
    /// # Errors
    ///
    /// Not a reviewer, or one's own (403); not waiting (404); or the database failed.
    pub async fn answer_family_evidence(
        &self,
        user: &str,
        tree: &str,
        table: Evidence,
        id: &str,
        answer: Answer,
    ) -> Result<(), AccountError> {
        let table = table.table();
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = member(&tx, tree, user).await?;
        if !me.role.reviews() {
            return Err(not_allowed());
        }
        let row = tx
            .query_opt(
                &format!("SELECT user_id FROM {table} WHERE id = $1 AND tree_id = $2 AND status = 'pending' FOR UPDATE"),
                &[&id, &tree],
            )
            .await?
            .ok_or_else(not_found)?;
        let by: Option<String> = row.get(0);
        if me.role != Role::Owner && by.as_deref() == Some(user) {
            return Err(not_allowed());
        }
        if answer == Answer::Reject {
            tx.execute(&format!("DELETE FROM {table} WHERE id = $1"), &[&id])
                .await?;
        } else {
            tx.execute(
                &format!("UPDATE {table} SET status = $2 WHERE id = $1"),
                &[&id, &answer.status()],
            )
            .await?;
        }
        tx.commit().await?;
        if let Some(by) = by {
            let notice = match answer {
                Answer::Approve => Notice::Approved,
                Answer::Reject => Notice::Rejected,
            };
            self.tell(tree, Audience::User(by), notice, user);
        }
        self.sweep_media().await;
        Ok(())
    }

    /// Deletes a file or source: one's own, the picture of oneself, or any for a reviewer.
    ///
    /// # Errors
    ///
    /// Not allowed (403), not there (404), or the database failed.
    pub async fn delete_family_evidence(
        &self,
        user: &str,
        tree: &str,
        table: Evidence,
        id: &str,
    ) -> Result<(), AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = member(&tx, tree, user).await?;
        let person = match table {
            Evidence::Media => "person_id",
            Evidence::Source => "NULL::varchar",
        };
        let table = table.table();
        let row = tx
            .query_opt(
                &format!("SELECT user_id, {person} FROM {table} WHERE id = $1 AND tree_id = $2"),
                &[&id, &tree],
            )
            .await?
            .ok_or_else(not_found)?;
        let of_me = me.person.is_some() && row.get::<_, Option<String>>(1) == me.person;
        if !me.role.reviews() && !mine(&row, 0, user) && !of_me {
            return Err(not_allowed());
        }
        tx.execute(&format!("DELETE FROM {table} WHERE id = $1"), &[&id])
            .await?;
        tx.commit().await?;
        self.sweep_media().await;
        Ok(())
    }

    /// "This is me": asks the reviewers to confirm it.
    ///
    /// # Errors
    ///
    /// Not a member (403); not living, a child, or someone else's place (422); or the database failed.
    pub async fn claim_family_person(
        &self,
        user: &str,
        tree: &str,
        person: &str,
        note: &str,
    ) -> Result<(), AccountError> {
        let note = limited(note, 500)?;
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        lock(&tx, tree).await?;
        let me = member(&tx, tree, user).await?;
        if !me.role.family() || me.person.is_some() {
            return Err(not_allowed());
        }
        let data = load(&tx, tree).await?;
        let p = data.people.get(person).ok_or(RuleError::PersonMissing)?;
        let year = this_year();
        if !p.facts.living(year) {
            return Err(rule("not_living"));
        }
        if p.facts
            .birth
            .is_some_and(|b| year - b.gregorian_year() < CLAIM_AGE)
        {
            return Err(rule("too_young"));
        }
        let taken: bool = tx
            .query_one(
                "SELECT EXISTS (SELECT 1 FROM family_members WHERE tree_id = $1 AND person_id = $2)",
                &[&tree, &person],
            )
            .await?
            .get(0);
        if taken {
            return Err(rule("already_claimed"));
        }
        tx.execute(
            "DELETE FROM family_claims WHERE tree_id = $1 AND user_id = $2 AND status = 'pending'",
            &[&tree, &user],
        )
        .await?;
        tx.execute(
            "INSERT INTO family_claims (id, tree_id, person_id, user_id, note, status) VALUES ($1, $2, $3, $4, $5, 'pending')",
            &[&new_id(), &tree, &person, &user, &note],
        )
        .await?;
        tx.commit().await?;
        self.tell(tree, Audience::Reviewers, Notice::Claim, user);
        Ok(())
    }

    /// Confirms or refuses who a member says they are.
    ///
    /// # Errors
    ///
    /// Not a reviewer, or a reviewer's own claim (403); not waiting (404); taken meanwhile (422); or
    /// the database failed.
    pub async fn answer_family_claim(
        &self,
        user: &str,
        tree: &str,
        claim: &str,
        answer: Answer,
    ) -> Result<(), AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        lock(&tx, tree).await?;
        let me = member(&tx, tree, user).await?;
        if !me.role.reviews() {
            return Err(not_allowed());
        }
        let row = tx
            .query_opt(
                "SELECT person_id, user_id FROM family_claims WHERE id = $1 AND tree_id = $2 AND status = 'pending'",
                &[&claim, &tree],
            )
            .await?
            .ok_or_else(not_found)?;
        let (person, by): (String, String) = (row.get(0), row.get(1));
        if me.role != Role::Owner && by == user {
            return Err(not_allowed());
        }
        if answer == Answer::Approve {
            if !load(&tx, tree).await?.people.contains_key(&person) {
                return Err(RuleError::PersonMissing.into());
            }
            let n = tx
                .execute(
                    "UPDATE family_members SET person_id = $3 WHERE tree_id = $1 AND user_id = $2
                     AND NOT EXISTS (SELECT 1 FROM family_members WHERE tree_id = $1 AND person_id = $3)",
                    &[&tree, &by, &person],
                )
                .await?;
            if n == 0 {
                return Err(rule("already_claimed"));
            }
        }
        tx.execute(
            "UPDATE family_claims SET status = $2 WHERE id = $1",
            &[&claim, &answer.status()],
        )
        .await?;
        tx.commit().await?;
        let notice = match answer {
            Answer::Approve => Notice::ClaimApproved,
            Answer::Reject => Notice::Rejected,
        };
        self.tell(tree, Audience::User(by), notice, user);
        Ok(())
    }

    /// A living person's own details: theirs in full, the family's when shared.
    ///
    /// # Errors
    ///
    /// Not a family member (403), or the database failed.
    pub async fn family_private(
        &self,
        user: &str,
        tree: &str,
        person: &str,
    ) -> Result<Value, AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = member(&tx, tree, user).await?;
        if !me.role.family() {
            return Err(not_allowed());
        }
        // Only what the person whose confirmed place this still is wrote.
        let row = tx
            .query_opt(
                "SELECT p.details, p.shared, p.user_id FROM family_private p
                 JOIN family_members m ON m.tree_id = p.tree_id AND m.user_id = p.user_id AND m.person_id = p.person_id
                 WHERE p.tree_id = $1 AND p.person_id = $2",
                &[&tree, &person],
            )
            .await?;
        let Some(row) = row else {
            return Ok(Value::Null);
        };
        let shared: bool = row.get(1);
        if !shared && row.get::<_, String>(2) != user {
            return Ok(Value::Null);
        }
        let mut details: PrivateDetails = from_text(row.get(0))?;
        details.shared = shared;
        Ok(json!(details))
    }

    /// Saves one's own details.
    ///
    /// # Errors
    ///
    /// Not one's own confirmed place (403), too long (422), or the database failed.
    pub async fn set_family_private(
        &self,
        user: &str,
        tree: &str,
        person: &str,
        details: &PrivateDetails,
    ) -> Result<(), AccountError> {
        let kept = PrivateDetails {
            phone: limited(&details.phone, 40)?,
            email: limited(&details.email, 320)?,
            address: limited(&details.address, 300)?,
            blood_group: limited(&details.blood_group, 8)?,
            shared: details.shared,
        };
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = member(&tx, tree, user).await?;
        if me.person.as_deref() != Some(person) {
            return Err(not_allowed());
        }
        tx.execute(
            "INSERT INTO family_private (tree_id, person_id, user_id, details, shared) VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (tree_id, person_id) DO UPDATE SET user_id = $3, details = $4, shared = $5",
            &[&tree, &person, &user, &to_text(&kept)?, &kept.shared],
        )
        .await?;
        tx.commit().await?;
        Ok(())
    }
}

fn mine(row: &Row, column: usize, user: &str) -> bool {
    row.get::<_, Option<&str>>(column) == Some(user)
}

/// A kind of evidence.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Evidence {
    /// A file.
    Media,
    /// A source.
    Source,
}

impl Evidence {
    const fn table(self) -> &'static str {
        match self {
            Self::Media => "family_media",
            Self::Source => "family_sources",
        }
    }
}
