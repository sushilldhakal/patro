//! Family trees on Postgres: who belongs to a tree, what they may do, and every change made.

use std::{collections::HashMap, time::SystemTime};

use jiff::{Timestamp, ToSpan as _, tz::TimeZone};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use tokio_postgres::{Row, Transaction};

use super::{
    notify::{Audience, Notice},
    tree::{Delta, Facts, Op, Person, RuleError, Tree},
};
use crate::{
    AccountError, Accounts,
    credentials::{hash_token, opaque_token},
    db::{iso_z, new_id, now, sys, ts},
};

/// Most trees one account may belong to.
const MAX_TREES: i64 = 20;
/// Most changes one contributor may have waiting in a tree.
const MAX_PENDING: i64 = 200;
/// Most open invitations in a tree.
const MAX_INVITES: i64 = 50;
/// How many relatives one link admits.
const INVITE_USES: i32 = 30;
/// How long a link works.
const INVITE_DAYS: i64 = 14;
/// Changes listed in the history.
const HISTORY: i64 = 200;

/// What a member may do.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Role {
    /// Everything; their own changes apply at once.
    Owner,
    /// Approves other people's changes.
    Reviewer,
    /// Submits changes.
    Contributor,
    /// Only looks.
    Viewer,
    /// Signed in and not a member, in a public tree: sees no living person, may send changes.
    Guest,
    /// A member of a connected family: sees no living person, changes nothing.
    Linked,
}

impl Role {
    pub(super) const fn as_str(self) -> &'static str {
        match self {
            Self::Owner => "owner",
            Self::Reviewer => "reviewer",
            Self::Contributor => "contributor",
            Self::Viewer => "viewer",
            Self::Guest => "guest",
            Self::Linked => "linked",
        }
    }

    fn parse(text: &str) -> Self {
        match text {
            "owner" => Self::Owner,
            "reviewer" => Self::Reviewer,
            "contributor" => Self::Contributor,
            _ => Self::Viewer,
        }
    }

    /// Whether it belongs to the family itself, not to an outsider looking in.
    pub(super) const fn family(self) -> bool {
        !matches!(self, Self::Guest | Self::Linked)
    }

    const fn submits(self) -> bool {
        !matches!(self, Self::Viewer | Self::Linked)
    }

    pub(super) const fn reviews(self) -> bool {
        matches!(self, Self::Owner | Self::Reviewer)
    }
}

/// A tree's own details.
#[derive(Debug, Clone, Default, Deserialize)]
#[serde(default)]
pub struct TreeDetails {
    /// Its name.
    pub name: String,
    /// Family name.
    pub thar: String,
    /// Gotra.
    pub gotra: String,
    /// Family deity.
    pub kuldevata: String,
    /// Ancestral place.
    pub multhalo: String,
}

impl TreeDetails {
    fn cleaned(&self) -> Result<Self, AccountError> {
        let mut d = self.clone();
        for (text, max) in [
            (&mut d.name, 120),
            (&mut d.thar, 80),
            (&mut d.gotra, 80),
            (&mut d.kuldevata, 120),
            (&mut d.multhalo, 200),
        ] {
            *text = limited(text, max)?;
        }
        if d.name.is_empty() {
            return Err(RuleError::NameRequired.into());
        }
        Ok(d)
    }
}

/// An invitation to make.
#[derive(Debug, Clone, Deserialize)]
pub struct NewInvite {
    /// What the relative may do: contributor or viewer.
    pub role: Role,
    /// The person the link is meant for, to open the tree there.
    #[serde(default)]
    pub person: Option<String>,
}

/// What a reviewer decides about a waiting change.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Decision {
    /// Apply it; refused when the person changed since it was written.
    Approve,
    /// Apply it over a newer version.
    ApproveAnyway,
    /// Turn it down.
    Reject,
}

impl From<RuleError> for AccountError {
    fn from(e: RuleError) -> Self {
        Self::Unprocessable(e.to_string())
    }
}

/// The caller's membership in a tree.
#[derive(Debug, Clone)]
pub(super) struct Member {
    pub(super) id: String,
    pub(super) role: Role,
    pub(super) name: String,
    pub(super) person: Option<String>,
}

pub(super) fn limited(text: &str, max: usize) -> Result<String, AccountError> {
    let text = text.trim();
    if text.chars().count() > max {
        return Err(RuleError::TooLong.into());
    }
    Ok(text.to_owned())
}

pub(super) fn person_name(text: &str) -> Result<String, AccountError> {
    let name = limited(text, 120)?;
    if name.is_empty() {
        return Err(RuleError::NameRequired.into());
    }
    Ok(name)
}

pub(super) fn not_allowed() -> AccountError {
    AccountError::Forbidden("not_allowed".to_owned())
}

pub(super) fn not_found() -> AccountError {
    AccountError::NotFound("Family tree not found".to_owned())
}

pub(super) fn to_text<T: Serialize>(value: &T) -> Result<String, AccountError> {
    serde_json::to_string(value).map_err(|e| AccountError::Database(e.to_string()))
}

pub(super) fn from_text<T: for<'de> Deserialize<'de>>(text: &str) -> Result<T, AccountError> {
    serde_json::from_str(text).map_err(|e| AccountError::Database(e.to_string()))
}

pub(super) fn this_year() -> i16 {
    now().to_zoned(TimeZone::UTC).year()
}

fn opt_iso(value: Option<SystemTime>) -> Value {
    value.map_or(Value::Null, |v| json!(iso_z(ts(v))))
}

/// The caller's place in a tree: a member, or (in a public or connected tree) an outsider.
pub(super) async fn member(
    tx: &Transaction<'_>,
    tree: &str,
    user: &str,
) -> Result<Member, AccountError> {
    if let Some(row) = tx
        .query_opt(
            "SELECT id, role, name, person_id FROM family_members WHERE tree_id = $1 AND user_id = $2",
            &[&tree, &user],
        )
        .await?
    {
        return Ok(Member {
            id: row.get(0),
            role: Role::parse(row.get(1)),
            name: row.get(2),
            person: row.get(3),
        });
    }
    let row = tx
        .query_one(
            "SELECT EXISTS (SELECT 1 FROM family_links l JOIN family_members m
                       ON m.tree_id = CASE WHEN l.tree_a = $1 THEN l.tree_b ELSE l.tree_a END
                     WHERE $1 IN (l.tree_a, l.tree_b) AND l.status = 'connected' AND m.user_id = $2),
                    EXISTS (SELECT 1 FROM family_trees WHERE id = $1 AND visibility = 'public'),
                    EXISTS (SELECT 1 FROM family_blocks WHERE tree_id = $1 AND user_id = $2)",
            &[&tree, &user],
        )
        .await?;
    // A block holds against every way in, a connected tree's member included.
    let role = match (row.get(0), row.get(1), row.get(2)) {
        (true, _, false) => Role::Linked,
        (_, true, false) => Role::Guest,
        _ => return Err(not_found()),
    };
    Ok(Member {
        id: String::new(),
        role,
        name: String::new(),
        person: None,
    })
}

/// Someone with no account, looking at a public tree.
pub(super) const fn visitor() -> Member {
    Member {
        id: String::new(),
        role: Role::Guest,
        name: String::new(),
        person: None,
    }
}

/// Holds the tree for this transaction, so two changes never read the same state.
pub(super) async fn lock(tx: &Transaction<'_>, tree: &str) -> Result<(), AccountError> {
    tx.query_opt(
        "SELECT 1 FROM family_trees WHERE id = $1 FOR UPDATE",
        &[&tree],
    )
    .await?
    .ok_or_else(not_found)?;
    Ok(())
}

pub(super) async fn load(tx: &Transaction<'_>, tree: &str) -> Result<Tree, AccountError> {
    let mut out = Tree::default();
    for row in tx
        .query(
            "SELECT person_id, father_id, mother_id, sib_order, facts, version FROM family_people WHERE tree_id = $1",
            &[&tree],
        )
        .await?
    {
        out.people.insert(
            row.get(0),
            Person {
                father: row.get(1),
                mother: row.get(2),
                order: row.get(3),
                facts: from_text(row.get(4))?,
                version: row.get(5),
            },
        );
    }
    for row in tx
        .query(
            "SELECT a_id, b_id, position FROM family_unions WHERE tree_id = $1",
            &[&tree],
        )
        .await?
    {
        out.unions.insert((row.get(0), row.get(1)), row.get(2));
    }
    Ok(out)
}

async fn save(tx: &Transaction<'_>, tree: &str, delta: &Delta) -> Result<(), AccountError> {
    for p in &delta.people {
        if let Some(after) = &p.after {
            tx.execute(
                "INSERT INTO family_identities (id) VALUES ($1) ON CONFLICT (id) DO NOTHING",
                &[&p.id],
            )
            .await?;
            tx.execute(
                "INSERT INTO family_people (tree_id, person_id, father_id, mother_id, sib_order, facts, version)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)
                 ON CONFLICT (tree_id, person_id) DO UPDATE SET father_id = $3, mother_id = $4,
                 sib_order = $5, facts = $6, version = $7",
                &[
                    &tree,
                    &p.id,
                    &after.father,
                    &after.mother,
                    &after.order,
                    &to_text(&after.facts)?,
                    &after.version,
                ],
            )
            .await?;
        } else {
            tx.execute(
                "DELETE FROM family_people WHERE tree_id = $1 AND person_id = $2",
                &[&tree, &p.id],
            )
            .await?;
            tx.execute(
                "UPDATE family_members SET person_id = NULL WHERE tree_id = $1 AND person_id = $2",
                &[&tree, &p.id],
            )
            .await?;
            tx.execute(
                "UPDATE family_pairs SET status = 'ended' WHERE status <> 'ended' AND
                 ((person_a = $2 AND link_id IN (SELECT id FROM family_links WHERE tree_a = $1))
               OR (person_b = $2 AND link_id IN (SELECT id FROM family_links WHERE tree_b = $1)))",
                &[&tree, &p.id],
            )
            .await?;
        }
    }
    for u in &delta.unions {
        let (a, b) = &u.couple;
        if let Some(position) = u.after {
            tx.execute(
                "INSERT INTO family_unions (tree_id, a_id, b_id, position) VALUES ($1, $2, $3, $4)
                 ON CONFLICT (tree_id, a_id, b_id) DO UPDATE SET position = $4",
                &[&tree, a, b, &position],
            )
            .await?;
        } else {
            tx.execute(
                "DELETE FROM family_unions WHERE tree_id = $1 AND a_id = $2 AND b_id = $3",
                &[&tree, a, b],
            )
            .await?;
        }
    }
    Ok(())
}

/// Whether this member sees everything about `id`, not just the year a living person was born.
fn sees_all(me: &Member, id: &str) -> bool {
    me.role.reviews() || me.person.as_deref() == Some(id)
}

pub(super) fn shown(me: &Member, id: &str, facts: &Facts) -> Facts {
    if !me.role.family() && facts.living(this_year()) {
        return Facts {
            sex: facts.sex,
            ..Facts::default()
        };
    }
    let mut f = facts.clone();
    if !sees_all(me, id) && f.living(this_year()) {
        f.birth = f.birth.map(super::tree::PastDate::year_only);
    }
    f
}

/// A change as it is shown: a birth a member may not see stays hidden inside it too.
fn shown_op(me: &Member, op: &Op) -> Op {
    let mut op = op.clone();
    let id = op.person().to_owned();
    if let Op::Add { facts, .. } | Op::Edit { facts, .. } = &mut op {
        *facts = shown(me, &id, facts);
    }
    op
}

fn change_out(me: &Member, user: &str, row: &Row) -> Result<Value, AccountError> {
    // Even their own: an edit of theirs may carry the full birth kept for them (submit_family_change).
    let op = shown_op(me, &from_text(row.get(2))?);
    Ok(json!({
        "id": row.get::<_, String>(0),
        "by": row.get::<_, String>(1),
        "mine": row.get::<_, Option<String>>(10).as_deref() == Some(user),
        "op": op,
        "title": row.get::<_, String>(3),
        "note": row.get::<_, String>(4),
        "status": row.get::<_, String>(5),
        "reviewer": row.get::<_, Option<String>>(6),
        "reason": row.get::<_, Option<String>>(7),
        "created_at": iso_z(ts(row.get(8))),
        "decided_at": opt_iso(row.get(9)),
    }))
}

const CHANGE: &str = "id, user_name, op, title, note, status, reviewer_name, reason, created_at, decided_at, user_id";

/// The name a change is listed under.
fn title_of(tree: &Tree, op: &Op) -> String {
    match op {
        Op::Add {
            existing: None,
            facts,
            ..
        } => facts.name.trim().chars().take(120).collect(),
        _ => tree
            .people
            .get(op.person())
            .map(|p| p.facts.name.clone())
            .unwrap_or_default(),
    }
}

async fn reading(
    c: &mut deadpool_postgres::Object,
) -> Result<deadpool_postgres::Transaction<'_>, AccountError> {
    Ok(c.build_transaction()
        .isolation_level(tokio_postgres::IsolationLevel::RepeatableRead)
        .read_only(true)
        .start()
        .await?)
}

fn people_out(me: &Member, data: &Tree) -> Vec<Value> {
    let year = this_year();
    data.people
        .iter()
        .map(|(id, p)| {
            let living = p.facts.living(year);
            json!({
                "id": id,
                "father": p.father,
                "mother": p.mother,
                "order": p.order,
                "version": p.version,
                "living": living,
                "hidden": living && !me.role.family(),
                "facts": shown(me, id, &p.facts),
            })
        })
        .collect()
}

async fn waiting_out(
    tx: &Transaction<'_>,
    tree: &str,
    me: &Member,
    user: &str,
) -> Result<Vec<Value>, AccountError> {
    let rows = tx
        .query(
            &format!(
                "SELECT {CHANGE} FROM family_changes WHERE tree_id = $1 AND status = 'pending' ORDER BY created_at"
            ),
            &[&tree],
        )
        .await?;
    rows.iter()
        .filter(|row| {
            me.role.reviews() || row.get::<_, Option<String>>(10).as_deref() == Some(user)
        })
        .map(|row| change_out(me, user, row))
        .collect()
}

async fn members_out(
    tx: &Transaction<'_>,
    tree: &str,
    user: &str,
) -> Result<Vec<Value>, AccountError> {
    Ok(tx
        .query(
            "SELECT id, name, role, person_id, user_id, notices FROM family_members WHERE tree_id = $1 ORDER BY created_at",
            &[&tree],
        )
        .await?
        .iter()
        .map(|r| {
            let me = r.get::<_, String>(4) == user;
            json!({
                "id": r.get::<_, String>(0),
                "name": r.get::<_, String>(1),
                "role": Role::parse(r.get(2)),
                "person": r.get::<_, Option<String>>(3),
                "me": me,
                "notices": me && r.get::<_, bool>(5),
            })
        })
        .collect())
}

/// What an outsider may build on: only people they can see.
fn outsider_may(data: &Tree, op: &Op) -> bool {
    let year = this_year();
    let seen = |id: &Option<String>| {
        id.as_ref()
            .is_none_or(|id| data.people.get(id).is_none_or(|p| !p.facts.living(year)))
    };
    match op {
        Op::Add {
            anchor,
            other_parent,
            existing,
            parent_of,
            ..
        } => {
            seen(anchor)
                && seen(other_parent)
                && seen(existing)
                && parent_of.iter().all(|id| seen(&Some(id.clone())))
        }
        Op::Edit { person, .. } | Op::Remove { person } => seen(&Some(person.clone())),
        Op::Unlink { .. } | Op::Unspouse { .. } => false,
    }
}

/// Gives a new person their id, and keeps what the sender may not set or was not shown.
fn prepare(me: &Member, current: &Tree, op: &mut Op) {
    match op {
        Op::Add { id, facts, .. } => {
            *id = new_id();
            if !me.role.reviews() {
                facts.marks.clear();
            }
        }
        Op::Edit { person, facts, .. } => {
            let Some(p) = current.people.get(person) else {
                if !me.role.reviews() {
                    facts.marks.clear();
                }
                return;
            };
            // How sure a fact is, is for reviewers to say.
            if !me.role.reviews() {
                facts.marks.clone_from(&p.facts.marks);
            }
            // The year-only birth they were shown must not replace the full one.
            if facts.birth == shown(me, person, &p.facts).birth {
                facts.birth = p.facts.birth;
            }
        }
        _ => {}
    }
}

/// Whether this only changes a person's own details, not their place in the family: what someone
/// whose place is confirmed may do without review.
fn own_details(me: &Member, data: &Tree, op: &Op) -> bool {
    let Op::Edit {
        person,
        facts,
        order,
    } = op
    else {
        return false;
    };
    me.role != Role::Viewer
        && me.person.as_ref() == Some(person)
        && data.people.get(person).is_some_and(|p| {
            let now = &p.facts;
            order.is_none_or(|o| o == p.order)
                && facts.sex == now.sex
                && facts.thar == now.thar
                && facts.gotra == now.gotra
                && facts.marks == now.marks
                && !facts.died
                && !facts.unknown
        })
}

/// Drops a person's facts from every change that carries them.
fn scrub(value: &mut Value, id: &str) {
    match value {
        Value::Object(map) => {
            let about = ["id", "person", "existing"]
                .iter()
                .any(|k| map.get(*k).and_then(Value::as_str) == Some(id));
            if about {
                let unknown = json!(Facts {
                    unknown: true,
                    ..Facts::default()
                });
                if map.contains_key("facts") {
                    map.insert("facts".to_owned(), unknown.clone());
                }
                for side in ["before", "after"] {
                    if let Some(Value::Object(p)) = map.get_mut(side)
                        && p.contains_key("facts")
                    {
                        p.insert("facts".to_owned(), unknown.clone());
                    }
                }
            }
            for v in map.values_mut() {
                scrub(v, id);
            }
        }
        Value::Array(items) => items.iter_mut().for_each(|v| scrub(v, id)),
        _ => {}
    }
}

impl Accounts {
    /// The trees the account belongs to.
    ///
    /// # Errors
    ///
    /// The database failed.
    pub async fn family_trees(&self, user: &str) -> Result<Value, AccountError> {
        let c = self.client().await?;
        let rows = c
            .query(
                "SELECT t.id, t.name, m.role,
                        (SELECT count(*) FROM family_people p WHERE p.tree_id = t.id),
                        (SELECT count(*) FROM family_changes h WHERE h.tree_id = t.id AND h.status = 'pending')
                 FROM family_members m JOIN family_trees t ON t.id = m.tree_id
                 WHERE m.user_id = $1 ORDER BY t.created_at",
                &[&user],
            )
            .await?;
        Ok(rows
            .iter()
            .map(|r| {
                let role = Role::parse(r.get(2));
                json!({
                    "id": r.get::<_, String>(0),
                    "name": r.get::<_, String>(1),
                    "role": role,
                    "people": r.get::<_, i64>(3),
                    "pending": if role.reviews() { r.get::<_, i64>(4) } else { 0 },
                })
            })
            .collect())
    }

    /// Starts a tree with the account as its owner.
    ///
    /// # Errors
    ///
    /// A missing name or too many trees (422), or the database failed.
    pub async fn create_family_tree(
        &self,
        user: &str,
        details: &TreeDetails,
        my_name: &str,
    ) -> Result<Value, AccountError> {
        let d = details.cleaned()?;
        let name = person_name(my_name)?;
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        self.room_for_tree(&tx, user).await?;
        let id = new_id();
        tx.execute(
            "INSERT INTO family_trees (id, name, thar, gotra, kuldevata, multhalo) VALUES ($1, $2, $3, $4, $5, $6)",
            &[&id, &d.name, &d.thar, &d.gotra, &d.kuldevata, &d.multhalo],
        )
        .await?;
        join(&tx, &id, user, Role::Owner, &name).await?;
        tx.commit().await?;
        Ok(json!({ "id": id }))
    }

    async fn room_for_tree(&self, tx: &Transaction<'_>, user: &str) -> Result<(), AccountError> {
        // Locks the account so two requests cannot both pass the count.
        tx.query_opt("SELECT 1 FROM users WHERE id = $1 FOR UPDATE", &[&user])
            .await?;
        let n: i64 = tx
            .query_one(
                "SELECT count(*) FROM family_members WHERE user_id = $1",
                &[&user],
            )
            .await?
            .get(0);
        if n >= MAX_TREES {
            return Err(AccountError::Unprocessable("too_many_trees".to_owned()));
        }
        Ok(())
    }

    /// A tree with everyone in it, its members and what waits. An outsider sees no living person,
    /// no members and only their own changes.
    ///
    /// # Errors
    ///
    /// Not a member, nor a public or connected tree (404), or the database failed.
    pub async fn family_tree(&self, user: &str, tree: &str) -> Result<Value, AccountError> {
        let mut c = self.client().await?;
        let tx = reading(&mut c).await?;
        let me = member(&tx, tree, user).await?;
        self.tree_out(&tx, tree, &me, user).await
    }

    pub(super) async fn tree_out(
        &self,
        tx: &Transaction<'_>,
        tree: &str,
        me: &Member,
        user: &str,
    ) -> Result<Value, AccountError> {
        let t = tx
            .query_one(
                "SELECT name, thar, gotra, kuldevata, multhalo, visibility, discoverable FROM family_trees WHERE id = $1",
                &[&tree],
            )
            .await?;
        let data = load(tx, tree).await?;
        let unions: Vec<Value> = data
            .unions
            .iter()
            .map(|((a, b), position)| json!({ "a": a, "b": b, "position": position }))
            .collect();
        let waiting = waiting_out(tx, tree, me, user).await?;
        let family = me.role.family();
        let members = if family {
            members_out(tx, tree, user).await?
        } else {
            Vec::new()
        };
        Ok(json!({
            "id": tree,
            "name": t.get::<_, String>(0),
            "thar": t.get::<_, String>(1),
            "gotra": t.get::<_, String>(2),
            "kuldevata": t.get::<_, String>(3),
            "multhalo": t.get::<_, String>(4),
            "visibility": t.get::<_, String>(5),
            "discoverable": t.get::<_, bool>(6),
            "role": me.role,
            "my_person": me.person,
            "people": people_out(me, &data),
            "unions": unions,
            "pending": waiting,
            "members": members,
            "portraits": self.portraits(tx, tree, me, &data).await?,
            "waiting_evidence": super::evidence::waiting_count(tx, tree, me, user).await?,
            "claims": super::evidence::claims_out(tx, tree, me, user).await?,
            "links": if family { super::links::connected(tx, tree).await? } else { json!([]) },
        }))
    }

    /// Changes a tree's name and details.
    ///
    /// # Errors
    ///
    /// Not the owner (403), a missing name (422), or the database failed.
    pub async fn update_family_tree(
        &self,
        user: &str,
        tree: &str,
        details: &TreeDetails,
    ) -> Result<(), AccountError> {
        let d = details.cleaned()?;
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = member(&tx, tree, user).await?;
        if me.role != Role::Owner {
            return Err(not_allowed());
        }
        tx.execute(
            "UPDATE family_trees SET name = $2, thar = $3, gotra = $4, kuldevata = $5, multhalo = $6 WHERE id = $1",
            &[&tree, &d.name, &d.thar, &d.gotra, &d.kuldevata, &d.multhalo],
        )
        .await?;
        tx.commit().await?;
        Ok(())
    }

    /// Deletes a tree for everyone.
    ///
    /// # Errors
    ///
    /// Not the owner (403), or the database failed.
    pub async fn delete_family_tree(&self, user: &str, tree: &str) -> Result<(), AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = member(&tx, tree, user).await?;
        if me.role != Role::Owner {
            return Err(not_allowed());
        }
        tx.execute("DELETE FROM family_trees WHERE id = $1", &[&tree])
            .await?;
        tx.commit().await?;
        self.sweep_media().await;
        Ok(())
    }

    /// Submits a change: the owner's applies at once, everyone else's waits for review.
    ///
    /// # Errors
    ///
    /// A viewer (403), a broken family rule (422), a newer version (409), or the database failed.
    pub async fn submit_family_change(
        &self,
        user: &str,
        tree: &str,
        mut op: Op,
        base: Option<i32>,
        note: &str,
        my_name: &str,
    ) -> Result<Value, AccountError> {
        let note = limited(note, 1000)?;
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        lock(&tx, tree).await?;
        let mut me = member(&tx, tree, user).await?;
        if !me.role.submits() {
            return Err(not_allowed());
        }
        let current = load(&tx, tree).await?;
        if me.role == Role::Guest {
            me.name = person_name(my_name)?;
            if !outsider_may(&current, &op) {
                return Err(not_allowed());
            }
        }
        if let Op::Add { facts, .. } | Op::Edit { facts, .. } = &op
            && me.role.reviews()
        {
            super::evidence::check_marks(&tx, tree, &current, op.person(), facts).await?;
        }
        prepare(&me, &current, &mut op);
        let direct = me.role == Role::Owner || own_details(&me, &current, &op);
        let first = !direct && Self::first_waiting(&tx, tree).await?;
        if !direct {
            let n: i64 = tx
                .query_one(
                    "SELECT count(*) FROM family_changes WHERE tree_id = $1 AND user_id = $2 AND status = 'pending'",
                    &[&tree, &user],
                )
                .await?
                .get(0);
            if n >= MAX_PENDING {
                return Err(AccountError::TooManyRequests);
            }
        }
        let delta = if direct {
            check_version(&current, &op, base)?;
            let (_, delta) = current.apply(&op)?;
            save(&tx, tree, &delta).await?;
            Some(to_text(&delta)?)
        } else {
            // Checked now against the tree with the waiting changes, so a relative can add a
            // grandfather to the father they have just submitted.
            let mut draft = current.clone();
            for row in tx
                .query(
                    "SELECT op FROM family_changes WHERE tree_id = $1 AND status = 'pending' AND user_id = $2 ORDER BY created_at",
                    &[&tree, &user],
                )
                .await?
            {
                if let Ok((next, _)) = draft.apply(&from_text(row.get(0))?) {
                    draft = next;
                }
            }
            draft.apply(&op)?;
            None
        };
        let id = new_id();
        let status = if direct { "approved" } else { "pending" };
        let decided = direct.then(|| sys(now()));
        let reviewer = direct.then(|| me.name.clone());
        tx.execute(
            "INSERT INTO family_changes (id, tree_id, user_id, user_name, op, title, note, base_version, status, delta, reviewer_name, decided_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)",
            &[
                &id,
                &tree,
                &user,
                &me.name,
                &to_text(&op)?,
                &title_of(&current, &op),
                &note,
                &base,
                &status,
                &delta,
                &reviewer,
                &decided,
            ],
        )
        .await?;
        tx.commit().await?;
        if first {
            super::notify::waiting(self, tree, user);
        }
        Ok(json!({ "id": id, "person": op.person(), "status": status }))
    }

    /// Approves or rejects a waiting change.
    ///
    /// # Errors
    ///
    /// Not a reviewer, or the reviewer's own change (403); a newer version (409); a broken family
    /// rule (422); already decided (404); or the database failed.
    pub async fn decide_family_change(
        &self,
        user: &str,
        tree: &str,
        change: &str,
        decision: Decision,
        reason: &str,
    ) -> Result<(), AccountError> {
        let reason = limited(reason, 500)?;
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        lock(&tx, tree).await?;
        let me = member(&tx, tree, user).await?;
        if !me.role.reviews() {
            return Err(not_allowed());
        }
        let row = tx
            .query_opt(
                "SELECT op, base_version, user_id FROM family_changes WHERE id = $1 AND tree_id = $2 AND status = 'pending'",
                &[&change, &tree],
            )
            .await?
            .ok_or_else(not_found)?;
        let sender: Option<String> = row.get(2);
        let own = sender.as_deref() == Some(user);
        if me.role != Role::Owner && own {
            return Err(not_allowed());
        }
        let (status, delta) = if decision == Decision::Reject {
            ("rejected", None)
        } else {
            let op: Op = from_text(row.get(0))?;
            let current = load(&tx, tree).await?;
            if decision == Decision::Approve {
                check_version(&current, &op, row.get(1))?;
            }
            let (_, delta) = current.apply(&op)?;
            save(&tx, tree, &delta).await?;
            ("approved", Some(to_text(&delta)?))
        };
        tx.execute(
            "UPDATE family_changes SET status = $2, delta = $3, reviewer_name = $4, reason = $5, decided_at = now() WHERE id = $1",
            &[&change, &status, &delta, &me.name, &reason],
        )
        .await?;
        tx.commit().await?;
        if let Some(sender) = sender {
            let notice = if status == "approved" {
                Notice::Approved
            } else {
                Notice::Rejected
            };
            self.tell(tree, Audience::User(sender), notice, user);
        }
        Ok(())
    }

    /// Takes back one's own waiting change.
    ///
    /// # Errors
    ///
    /// Not theirs or already decided (404), or the database failed.
    pub async fn withdraw_family_change(
        &self,
        user: &str,
        tree: &str,
        change: &str,
    ) -> Result<(), AccountError> {
        let c = self.client().await?;
        let n = c
            .execute(
                "DELETE FROM family_changes WHERE id = $1 AND tree_id = $2 AND user_id = $3 AND status = 'pending'",
                &[&change, &tree, &user],
            )
            .await?;
        if n == 0 {
            return Err(not_found());
        }
        Ok(())
    }

    /// Takes back an approved change, unless something it touched changed since.
    ///
    /// # Errors
    ///
    /// Not a reviewer (403), changed since (409), not an approved change (404), or the database
    /// failed.
    pub async fn undo_family_change(
        &self,
        user: &str,
        tree: &str,
        change: &str,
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
                "SELECT delta FROM family_changes WHERE id = $1 AND tree_id = $2 AND status = 'approved' AND delta IS NOT NULL",
                &[&change, &tree],
            )
            .await?
            .ok_or_else(not_found)?;
        let delta: Delta = from_text(row.get(0))?;
        let current = load(&tx, tree).await?;
        let back = delta.reversed();
        if !current.unchanged_since(&delta) || !current.holds_after(&back) {
            return Err(AccountError::Conflict("changed_since".to_owned()));
        }
        save(&tx, tree, &back).await?;
        tx.execute(
            "UPDATE family_changes SET status = 'undone', reviewer_name = $2, decided_at = now() WHERE id = $1",
            &[&change, &me.name],
        )
        .await?;
        tx.commit().await?;
        Ok(())
    }

    /// Removes a person and erases what the history says about them.
    ///
    /// # Errors
    ///
    /// Not the owner (403), not in the tree (422), or the database failed.
    pub async fn erase_family_person(
        &self,
        user: &str,
        tree: &str,
        person: &str,
    ) -> Result<(), AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        lock(&tx, tree).await?;
        let me = member(&tx, tree, user).await?;
        if me.role != Role::Owner {
            return Err(not_allowed());
        }
        let current = load(&tx, tree).await?;
        let (_, delta) = current.apply(&Op::Remove {
            person: person.to_owned(),
        })?;
        save(&tx, tree, &delta).await?;
        super::evidence::forget(&tx, tree, person).await?;
        for row in tx
            .query(
                "SELECT id, op, delta, title FROM family_changes WHERE tree_id = $1 AND (position($2 in op) > 0 OR position($2 in coalesce(delta, '')) > 0)",
                &[&tree, &person],
            )
            .await?
        {
            let mut op: Value = from_text(row.get(1))?;
            let about = ["id", "person", "existing"]
                .iter()
                .any(|k| op.get(*k).and_then(Value::as_str) == Some(person));
            scrub(&mut op, person);
            let delta = match row.get::<_, Option<String>>(2) {
                None => None,
                Some(text) => {
                    let mut d: Value = from_text(&text)?;
                    scrub(&mut d, person);
                    Some(to_text(&d)?)
                }
            };
            let title: String = if about { String::new() } else { row.get(3) };
            let note_sql = if about { ", note = ''" } else { "" };
            tx.execute(
                &format!("UPDATE family_changes SET op = $2, delta = $3, title = $4{note_sql} WHERE id = $1"),
                &[&row.get::<_, String>(0), &to_text(&op)?, &delta, &title],
            )
            .await?;
        }
        tx.execute(
            "INSERT INTO family_changes (id, tree_id, user_id, user_name, op, title, note, status, reviewer_name, decided_at)
             VALUES ($1, $2, $3, $4, $5, '', '', 'approved', $4, now())",
            &[
                &new_id(),
                &tree,
                &user,
                &me.name,
                &to_text(&Op::Remove { person: person.to_owned() })?,
            ],
        )
        .await?;
        tx.commit().await?;
        self.sweep_media().await;
        Ok(())
    }

    /// A tree's latest changes, newest first. Others' waiting and rejected ones are for reviewers.
    ///
    /// # Errors
    ///
    /// Not a member (404), or the database failed.
    pub async fn family_history(&self, user: &str, tree: &str) -> Result<Value, AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = member(&tx, tree, user).await?;
        if !me.role.family() {
            return Err(not_allowed());
        }
        let rows = tx
            .query(
                &format!(
                    "SELECT {CHANGE} FROM family_changes WHERE tree_id = $1 ORDER BY COALESCE(decided_at, created_at) DESC LIMIT {HISTORY}"
                ),
                &[&tree],
            )
            .await?;
        let mut out = Vec::new();
        for row in &rows {
            let mine = row.get::<_, Option<String>>(10).as_deref() == Some(user);
            let public = matches!(row.get::<_, &str>(5), "approved" | "undone");
            if mine || public || me.role.reviews() {
                out.push(change_out(&me, user, row)?);
            }
        }
        Ok(Value::Array(out))
    }

    /// Sets a member's role, or which person of the tree they are (an empty id: nobody).
    ///
    /// # Errors
    ///
    /// Only the owner confirms identities (403); the person must be in the tree (422).
    pub async fn set_family_member(
        &self,
        user: &str,
        tree: &str,
        member_id: &str,
        role: Option<Role>,
        person: Option<String>,
    ) -> Result<(), AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        lock(&tx, tree).await?;
        let me = member(&tx, tree, user).await?;
        if me.role != Role::Owner {
            return Err(not_allowed());
        }
        if let Some(role) = role {
            if member_id == me.id && role != Role::Owner {
                keep_an_owner(&tx, tree, member_id).await?;
            }
            tx.execute(
                "UPDATE family_members SET role = $3 WHERE id = $1 AND tree_id = $2",
                &[&member_id, &tree, &role.as_str()],
            )
            .await?;
        }
        if let Some(person) = person {
            let person = Some(person).filter(|p| !p.is_empty());
            if let Some(p) = &person
                && !load(&tx, tree).await?.people.contains_key(p)
            {
                return Err(RuleError::PersonMissing.into());
            }
            tx.execute(
                "UPDATE family_members SET person_id = $3 WHERE id = $1 AND tree_id = $2",
                &[&member_id, &tree, &person],
            )
            .await?;
        }
        tx.commit().await?;
        Ok(())
    }

    /// Takes a member out (the owner), or leaves a tree. The links the member made are cancelled; a
    /// member taken out also loses the link they came in by, so no old link brings them back (links
    /// from before links were tracked are all cancelled then, since any of them could be theirs).
    ///
    /// # Errors
    ///
    /// Not allowed (403), the only owner (409), or the database failed.
    pub async fn remove_family_member(
        &self,
        user: &str,
        tree: &str,
        member_id: &str,
    ) -> Result<(), AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        lock(&tx, tree).await?;
        let me = member(&tx, tree, user).await?;
        if !me.role.family() || (me.role != Role::Owner && me.id != member_id) {
            return Err(not_allowed());
        }
        keep_an_owner(&tx, tree, member_id).await?;
        let gone = tx
            .query_opt(
                "DELETE FROM family_members WHERE id = $1 AND tree_id = $2 RETURNING user_id, name",
                &[&member_id, &tree],
            )
            .await?;
        if let Some(gone) = gone {
            let gone_user: String = gone.get(0);
            let removed = me.id != member_id;
            if removed {
                // Taken out, not leaving: blocked, so no other member's open link lets them back in. The
                // family's blocked list (unblock) is the way back.
                tx.execute(
                    "INSERT INTO family_blocks (tree_id, user_id, user_name) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING",
                    &[&tree, &gone_user, &gone.get::<_, String>(1)],
                )
                .await?;
            }
            // The links they made go with them; links others made stay for the rest of the family.
            tx.execute(
                "DELETE FROM family_invites WHERE tree_id = $1 AND created_by = $2",
                &[&tree, &gone_user],
            )
            .await?;
        }
        tx.commit().await?;
        Ok(())
    }

    /// Makes an invitation link's token. Only its hash is kept.
    ///
    /// # Errors
    ///
    /// A contributor may invite contributors and viewers; a viewer nobody (403). Too many open
    /// links (422), or the database failed.
    pub async fn create_family_invite(
        &self,
        user: &str,
        tree: &str,
        invite: &NewInvite,
    ) -> Result<Value, AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        lock(&tx, tree).await?;
        let me = member(&tx, tree, user).await?;
        if me.role == Role::Viewer || !me.role.family() {
            return Err(not_allowed());
        }
        if !matches!(invite.role, Role::Contributor | Role::Viewer) {
            return Err(not_allowed());
        }
        if let Some(p) = &invite.person
            && !load(&tx, tree).await?.people.contains_key(p)
        {
            return Err(RuleError::PersonMissing.into());
        }
        tx.execute(
            "DELETE FROM family_invites WHERE tree_id = $1 AND (expires_at < now() OR uses_left < 1)",
            &[&tree],
        )
        .await?;
        let open: i64 = tx
            .query_one(
                "SELECT count(*) FROM family_invites WHERE tree_id = $1",
                &[&tree],
            )
            .await?
            .get(0);
        if open >= MAX_INVITES {
            return Err(AccountError::Unprocessable("too_many_invites".to_owned()));
        }
        let token = opaque_token();
        let expires: Timestamp = now() + (INVITE_DAYS * 24).hours();
        tx.execute(
            "INSERT INTO family_invites (id, tree_id, token_hash, role, person_id, inviter_name, uses_left, expires_at, created_by)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
            &[
                &new_id(),
                &tree,
                &hash_token(&token),
                &invite.role.as_str(),
                &invite.person,
                &me.name,
                &INVITE_USES,
                &sys(expires),
                &user,
            ],
        )
        .await?;
        tx.commit().await?;
        Ok(json!({ "token": token, "expires_at": iso_z(expires) }))
    }

    /// The open links, for the owner and reviewers.
    ///
    /// # Errors
    ///
    /// Not a reviewer (403), or the database failed.
    pub async fn family_invites(&self, user: &str, tree: &str) -> Result<Value, AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = member(&tx, tree, user).await?;
        if !me.role.reviews() {
            return Err(not_allowed());
        }
        Ok(tx
            .query(
                "SELECT id, role, inviter_name, uses_left, expires_at FROM family_invites
                 WHERE tree_id = $1 AND expires_at > now() AND uses_left > 0 ORDER BY created_at DESC",
                &[&tree],
            )
            .await?
            .iter()
            .map(|r| {
                json!({
                    "id": r.get::<_, String>(0),
                    "role": Role::parse(r.get(1)),
                    "by": r.get::<_, String>(2),
                    "uses_left": r.get::<_, i32>(3),
                    "expires_at": iso_z(ts(r.get(4))),
                })
            })
            .collect())
    }

    /// Cancels a link.
    ///
    /// # Errors
    ///
    /// Not a reviewer (403), or the database failed.
    pub async fn delete_family_invite(
        &self,
        user: &str,
        tree: &str,
        invite: &str,
    ) -> Result<(), AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = member(&tx, tree, user).await?;
        if !me.role.reviews() {
            return Err(not_allowed());
        }
        tx.execute(
            "DELETE FROM family_invites WHERE id = $1 AND tree_id = $2",
            &[&invite, &tree],
        )
        .await?;
        tx.commit().await?;
        Ok(())
    }

    /// What a link shows before signing in: the tree's name and who sent it, nobody in the tree.
    ///
    /// # Errors
    ///
    /// An unknown, used up or expired link (400), or the database failed.
    pub async fn family_invite_preview(&self, token: &str) -> Result<Value, AccountError> {
        let c = self.client().await?;
        let row = c
            .query_opt(
                "SELECT t.name, i.inviter_name FROM family_invites i JOIN family_trees t ON t.id = i.tree_id
                 WHERE i.token_hash = $1 AND i.expires_at > now() AND i.uses_left > 0 AND i.role <> 'connect'",
                &[&hash_token(token)],
            )
            .await?
            .ok_or_else(bad_invite)?;
        Ok(json!({ "tree": row.get::<_, String>(0), "by": row.get::<_, String>(1) }))
    }

    /// Joins the tree a link is for. A member who opens it again just gets the tree.
    ///
    /// # Errors
    ///
    /// An unknown, used up or expired link (400), a missing name or too many trees (422), or the
    /// database failed.
    pub async fn accept_family_invite(
        &self,
        user: &str,
        token: &str,
        my_name: &str,
    ) -> Result<Value, AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let row = tx
            .query_opt(
                "SELECT id, tree_id, role, person_id FROM family_invites
                 WHERE token_hash = $1 AND expires_at > now() AND uses_left > 0 AND role <> 'connect' FOR UPDATE",
                &[&hash_token(token)],
            )
            .await?
            .ok_or_else(bad_invite)?;
        let tree: String = row.get(1);
        let person: Option<String> = row.get(3);
        // Someone the family blocked cannot come back through an old link.
        if tx
            .query_opt(
                "SELECT 1 FROM family_blocks WHERE tree_id = $1 AND user_id = $2",
                &[&tree, &user],
            )
            .await?
            .is_some()
        {
            // Said plainly: they were taken out, and only the family (its blocked list) lets them back.
            return Err(AccountError::Forbidden("removed_from_tree".to_owned()));
        }
        let out = json!({ "tree": tree, "person": person });
        let already = tx
            .query_opt(
                "SELECT 1 FROM family_members WHERE tree_id = $1 AND user_id = $2",
                &[&tree, &user],
            )
            .await?
            .is_some();
        if already {
            return Ok(out);
        }
        let name = person_name(my_name)?;
        self.room_for_tree(&tx, user).await?;
        let invite: String = row.get(0);
        join(&tx, &tree, user, Role::parse(row.get(2)), &name).await?;
        tx.execute(
            "UPDATE family_members SET invite_id = $3 WHERE tree_id = $1 AND user_id = $2",
            &[&tree, &user, &invite],
        )
        .await?;
        tx.execute(
            "UPDATE family_invites SET uses_left = uses_left - 1 WHERE id = $1",
            &[&invite],
        )
        .await?;
        tx.commit().await?;
        self.tell(&tree, Audience::Reviewers, Notice::Joined, user);
        Ok(out)
    }
}

/// Before an account goes: hands each tree it alone owns to another member (a reviewer first),
/// and deletes a tree nobody else belongs to.
pub(crate) async fn leave_all(tx: &Transaction<'_>, user: &str) -> Result<(), AccountError> {
    let trees = tx
        .query(
            "SELECT tree_id FROM family_members WHERE user_id = $1 AND role = 'owner' ORDER BY tree_id",
            &[&user],
        )
        .await?;
    for row in trees {
        let tree: String = row.get(0);
        lock(tx, &tree).await?;
        let others: HashMap<String, (String, SystemTime)> = tx
            .query(
                "SELECT id, role, created_at FROM family_members WHERE tree_id = $1 AND user_id <> $2",
                &[&tree, &user],
            )
            .await?
            .iter()
            .map(|r| (r.get(0), (r.get(1), r.get(2))))
            .collect();
        if others.values().any(|(role, _)| role == "owner") {
            continue;
        }
        let rank = |role: &str| match role {
            "reviewer" => 0,
            "contributor" => 1,
            _ => 2,
        };
        if let Some((heir, _)) = others
            .iter()
            .min_by_key(|(id, (role, since))| (rank(role), *since, (*id).clone()))
        {
            tx.execute(
                "UPDATE family_members SET role = 'owner' WHERE id = $1",
                &[heir],
            )
            .await?;
        } else {
            tx.execute("DELETE FROM family_trees WHERE id = $1", &[&tree])
                .await?;
        }
    }
    Ok(())
}

pub(super) fn bad_invite() -> AccountError {
    AccountError::InvalidLink("invite_invalid".to_owned())
}

/// A change written against an older version of the person is not applied over the newer one.
fn check_version(tree: &Tree, op: &Op, base: Option<i32>) -> Result<(), AccountError> {
    let Some(base) = base else {
        return Ok(());
    };
    match tree.people.get(op.person()) {
        Some(p) if p.version != base => Err(AccountError::Conflict("changed_since".to_owned())),
        _ => Ok(()),
    }
}

async fn join(
    tx: &Transaction<'_>,
    tree: &str,
    user: &str,
    role: Role,
    name: &str,
) -> Result<(), AccountError> {
    tx.execute(
        "INSERT INTO family_members (id, tree_id, user_id, role, name) VALUES ($1, $2, $3, $4, $5)",
        &[&new_id(), &tree, &user, &role.as_str(), &name],
    )
    .await?;
    Ok(())
}

/// Refuses to leave a tree without an owner.
async fn keep_an_owner(
    tx: &Transaction<'_>,
    tree: &str,
    leaving: &str,
) -> Result<(), AccountError> {
    let owners: i64 = tx
        .query_one(
            "SELECT count(*) FROM family_members WHERE tree_id = $1 AND role = 'owner' AND id <> $2",
            &[&tree, &leaving],
        )
        .await?
        .get(0);
    if owners == 0 {
        return Err(AccountError::Conflict("last_owner".to_owned()));
    }
    Ok(())
}
