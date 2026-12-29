//! Connecting two families' trees. Nothing is merged: both keep their own facts and members, and a
//! pair says that a person here and a person there are the same one. Both families agree to compare,
//! both approve every pair, and either can end it.

use std::{
    collections::{BTreeSet, HashMap},
    sync::Arc,
};

use serde_json::{Value, json};
use tokio_postgres::Transaction;

use super::{
    notify::{Audience, Notice},
    store::{Member, bad_invite, load, member, not_allowed, not_found, this_year},
    tree::{Person, Sex, Tree},
};
use crate::{
    AccountError, Accounts,
    credentials::{hash_token, opaque_token},
    db::{iso_z, new_id, now, sys},
};

/// How long a connect code works.
const CODE_DAYS: i64 = 14;
/// Trees looked through for a possible match.
const LOOKED_AT: i64 = 200;
/// A match is worth showing from this score.
const WORTH_SHOWING: u32 = 55;
/// Suggestions per comparison.
const SUGGESTED: usize = 20;
/// Pairs scored at most between two trees; past it the rest go unsuggested. Two trees of
/// thousands otherwise held a core for seconds.
const MOST_PAIRS: usize = 200_000;
/// Trees of a matching thar compared at most for one tree's suggestions (the newest first).
const COMPARED_TREES: usize = 30;
/// One comparison at a time, on the blocking pool, so suggestions never take both cores.
static COMPARING: tokio::sync::Semaphore = tokio::sync::Semaphore::const_new(1);

/// What a reviewer does to a link.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LinkAction {
    /// Agrees to compare.
    Agree,
    /// Ends it, whatever its state.
    End,
}

/// What a reviewer does to a pair.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PairAction {
    /// Their family's yes.
    Approve,
    /// No, or no longer.
    End,
}

struct Link {
    id: String,
    tree_a: String,
    tree_b: String,
    status: String,
}

impl Link {
    fn other(&self, tree: &str) -> &str {
        if self.tree_a == tree {
            &self.tree_b
        } else {
            &self.tree_a
        }
    }

    /// The pair column holding this tree's person, then the other's.
    fn columns(&self, tree: &str) -> (&'static str, &'static str) {
        if self.tree_a == tree {
            ("a", "b")
        } else {
            ("b", "a")
        }
    }
}

async fn reviewer(tx: &Transaction<'_>, tree: &str, user: &str) -> Result<Member, AccountError> {
    let me = member(tx, tree, user).await?;
    if me.role.reviews() {
        Ok(me)
    } else {
        Err(not_allowed())
    }
}

async fn link(tx: &Transaction<'_>, tree: &str, id: &str) -> Result<Link, AccountError> {
    let row = tx
        .query_opt(
            "SELECT id, tree_a, tree_b, status FROM family_links WHERE id = $1 AND $2 IN (tree_a, tree_b) FOR UPDATE",
            &[&id, &tree],
        )
        .await?
        .ok_or_else(not_found)?;
    Ok(Link {
        id: row.get(0),
        tree_a: row.get(1),
        tree_b: row.get(2),
        status: row.get(3),
    })
}

/// The families this one is connected to, with the people they share.
pub(super) async fn connected(tx: &Transaction<'_>, tree: &str) -> Result<Value, AccountError> {
    let rows = tx
        .query(
            "SELECT l.id, t.id, t.name, l.tree_a = $1, p.person_a, p.person_b FROM family_links l
             JOIN family_trees t ON t.id = CASE WHEN l.tree_a = $1 THEN l.tree_b ELSE l.tree_a END
             LEFT JOIN family_pairs p ON p.link_id = l.id AND p.status = 'joined'
             WHERE $1 IN (l.tree_a, l.tree_b) AND l.status = 'connected' ORDER BY l.created_at",
            &[&tree],
        )
        .await?;
    let mut out: Vec<Value> = Vec::new();
    for r in rows {
        let id: String = r.get(0);
        if out.last().is_none_or(|l| l["id"] != id) {
            out.push(json!({ "id": id, "tree": r.get::<_, String>(1), "name": r.get::<_, String>(2), "pairs": [] }));
        }
        let (a, b): (Option<String>, Option<String>) = (r.get(4), r.get(5));
        let (mine, theirs) = if r.get(3) { (a, b) } else { (b, a) };
        if let (Some(last), Some(mine), Some(theirs)) = (out.last_mut(), mine, theirs)
            && let Some(pairs) = last["pairs"].as_array_mut()
        {
            pairs.push(json!({ "mine": mine, "theirs": theirs }));
        }
    }
    Ok(json!(out))
}

// ── likeness ────────────────────────────────────────────────────────────────

/// A name as it sounds, so `ढकाल`, `Dhakal` and `Dhakaal` compare equal.
fn sound(name: &str) -> String {
    let mut out = String::new();
    let mut open = false;
    for c in name.chars() {
        let (text, consonant) = match c {
            'क' => ("k", true),
            'ख' => ("kh", true),
            'ग' => ("g", true),
            'घ' => ("gh", true),
            'ङ' | 'ञ' | 'ण' | 'न' => ("n", true),
            'च' | 'छ' => ("ch", true),
            'ज' | 'झ' => ("j", true),
            'ट' | 'त' => ("t", true),
            'ठ' | 'थ' => ("th", true),
            'ड' | 'द' => ("d", true),
            'ढ' | 'ध' => ("dh", true),
            'प' => ("p", true),
            'फ' => ("ph", true),
            'ब' | 'व' => ("b", true),
            'भ' => ("bh", true),
            'म' => ("m", true),
            'य' => ("y", true),
            'र' => ("r", true),
            'ल' => ("l", true),
            'श' | 'ष' => ("sh", true),
            'स' => ("s", true),
            'ह' => ("h", true),
            'अ' | 'आ' => ("a", false),
            'ा' => {
                out.push('a');
                open = false;
                continue;
            }
            'इ' | 'ई' | 'ि' | 'ी' => ("i", false),
            'उ' | 'ऊ' | 'ु' | 'ू' => ("u", false),
            'ऋ' | 'ृ' => ("ri", false),
            'ए' | 'ऐ' | 'े' | 'ै' => ("e", false),
            'ओ' | 'औ' | 'ो' | 'ौ' => ("o", false),
            'ं' | 'ँ' => ("n", false),
            '्' => {
                open = false;
                continue;
            }
            c if c.is_ascii_alphabetic() => {
                if open {
                    out.push('a');
                    open = false;
                }
                out.push(c.to_ascii_lowercase());
                continue;
            }
            _ => {
                // A word's last consonant is not followed by its vowel (ढकाल is Dhakal).
                open = false;
                continue;
            }
        };
        // The written vowel sign replaces the consonant's own; any other letter follows it.
        let sign = ('\u{093e}'..='\u{094c}').contains(&c);
        if open && !sign {
            out.push('a');
        }
        out.push_str(text);
        open = consonant;
    }
    // Spellings that differ only in habit.
    let mut flat = String::new();
    for c in out
        .replace("aa", "a")
        .replace("ee", "i")
        .replace("oo", "u")
        .replace("sh", "s")
        .replace(['w', 'v'], "b")
        .replace('z', "j")
        .chars()
    {
        if !flat.ends_with(c) {
            flat.push(c);
        }
    }
    flat
}

/// How many letters differ, as a share of the longer name (0 the same, 1 nothing alike).
fn apart(a: &str, b: &str) -> f64 {
    let (a, b): (Vec<char>, Vec<char>) = (a.chars().collect(), b.chars().collect());
    let longest = a.len().max(b.len());
    if longest == 0 {
        return 1.0;
    }
    let mut row: Vec<usize> = (0..=b.len()).collect();
    for (i, x) in a.iter().enumerate() {
        let mut corner = i;
        row[0] = i + 1;
        for (j, y) in b.iter().enumerate() {
            let next = (corner + usize::from(x != y))
                .min(row[j] + 1)
                .min(row[j + 1] + 1);
            corner = row[j + 1];
            row[j + 1] = next;
        }
    }
    #[expect(
        clippy::cast_precision_loss,
        reason = "names are a few dozen letters long"
    )]
    let share = row[b.len()] as f64 / longest as f64;
    share
}

/// A person's names as they sound, with each name's first word too (a married name changes the
/// last). Empty for an unknown person, who is like no one.
fn sounds(p: &Person) -> Vec<String> {
    if p.facts.unknown {
        return Vec::new();
    }
    std::iter::once(p.facts.name.as_str())
        .chain(p.facts.other_names.split([',', '/', ';']))
        .flat_map(|n| {
            [
                sound(n),
                n.split_whitespace().next().map(sound).unwrap_or_default(),
            ]
        })
        .filter(|n| n.len() > 2)
        .collect()
}

fn alike(a: &[String], b: &[String]) -> bool {
    a.iter().any(|x| b.iter().any(|y| apart(x, y) <= 0.2))
}

/// A tree with everyone's [`sounds`] worked out once, not once per pair scored.
struct Sounded<'t> {
    tree: &'t Tree,
    sounds: HashMap<&'t str, Vec<String>>,
}

impl<'t> Sounded<'t> {
    fn new(tree: &'t Tree) -> Self {
        let sounds = tree
            .people
            .iter()
            .map(|(id, p)| (id.as_str(), sounds(p)))
            .collect();
        Self { tree, sounds }
    }

    fn of(&self, id: &str) -> &[String] {
        self.sounds.get(id).map_or(&[], Vec::as_slice)
    }
}

/// The ids of a person's spouses who are in the tree.
fn spouses<'t>(tree: &'t Tree, id: &'t str) -> impl Iterator<Item = &'t str> {
    tree.unions.keys().filter_map(move |(a, b)| {
        let other = if a == id {
            b
        } else if b == id {
            a
        } else {
            return None;
        };
        tree.people.contains_key(other).then_some(other.as_str())
    })
}

/// How likely two people are the same, out of 100. A shared name alone is never enough to show.
fn likeness(ta: &Sounded<'_>, a: &str, tb: &Sounded<'_>, b: &str) -> u32 {
    let (Some(pa), Some(pb)) = (ta.tree.people.get(a), tb.tree.people.get(b)) else {
        return 0;
    };
    let (sa, sb) = (pa.facts.sex, pb.facts.sex);
    if (sa != sb && sa != Sex::Unknown && sb != Sex::Unknown) || !alike(ta.of(a), tb.of(b)) {
        return 0;
    }
    // Whether two parents in their trees are alike; `None` unless both are there.
    let both = |x: &Option<String>, y: &Option<String>| match (x, y) {
        (Some(x), Some(y)) if ta.tree.people.contains_key(x) && tb.tree.people.contains_key(y) => {
            Some(alike(ta.of(x), tb.of(y)))
        }
        _ => None,
    };
    let mut score = 35;
    for same in [both(&pa.father, &pb.father), both(&pa.mother, &pb.mother)] {
        match same {
            Some(true) => score += 20,
            // Known parents that differ speak against it.
            Some(false) => score -= 15,
            None => {}
        }
    }
    if spouses(ta.tree, a).any(|x| spouses(tb.tree, b).any(|y| alike(ta.of(x), tb.of(y)))) {
        score += 20;
    }
    if let (Some(x), Some(y)) = (pa.facts.birth, pb.facts.birth) {
        match (x.gregorian_year() - y.gregorian_year()).abs() {
            0..=2 => score += 20,
            3..=8 => {}
            _ => score -= 30,
        }
    }
    let place = sound(&pa.facts.birthplace);
    if place.len() > 2 && place == sound(&pb.facts.birthplace) {
        score += 10;
    }
    u32::try_from(score.clamp(0, 100)).unwrap_or_default()
}

/// The likeliest pairs between two trees, best first.
///
/// Only people whose names start with the same sound are scored (a slip in a name's first letter
/// is the rare miss this costs), and at most [`MOST_PAIRS`] of them.
fn likely(ta: &Tree, tb: &Tree) -> Vec<(String, String, u32)> {
    let (ta, tb) = (Sounded::new(ta), Sounded::new(tb));
    let mut by_start: HashMap<char, BTreeSet<&str>> = HashMap::new();
    for (id, names) in &tb.sounds {
        for start in names.iter().filter_map(|n| n.chars().next()) {
            by_start.entry(start).or_default().insert(id);
        }
    }
    let mut out = Vec::new();
    let mut scored = 0;
    'people: for a in ta.tree.people.keys() {
        let candidates: BTreeSet<&str> = ta
            .of(a)
            .iter()
            .filter_map(|n| n.chars().next())
            .filter_map(|start| by_start.get(&start))
            .flatten()
            .copied()
            .collect();
        for b in candidates {
            scored += 1;
            if scored > MOST_PAIRS {
                break 'people;
            }
            let score = likeness(&ta, a, &tb, b);
            if score >= WORTH_SHOWING {
                out.push((a.clone(), b.to_owned(), score));
            }
        }
    }
    out.sort_by(|x, y| y.2.cmp(&x.2).then_with(|| (&x.0, &x.1).cmp(&(&y.0, &y.1))));
    let (mut used_a, mut used_b) = (BTreeSet::new(), BTreeSet::new());
    out.retain(|(a, b, _)| used_a.insert(a.clone()) && used_b.insert(b.clone()));
    out.truncate(SUGGESTED);
    out
}

/// [`likely`] on the blocking pool, one comparison at a time ([`COMPARING`]). The turn moves into
/// the task, so a dropped request frees it only when the comparison is done.
async fn likely_off_workers(ta: Arc<Tree>, tb: Arc<Tree>) -> Vec<(String, String, u32)> {
    let turn = COMPARING.acquire().await.ok();
    tokio::task::spawn_blocking(move || {
        let _turn = turn;
        likely(&ta, &tb)
    })
    .await
    .unwrap_or_else(|e| std::panic::resume_unwind(e.into_panic()))
}

/// What a reviewer of the other family sees of a person while comparing: enough to recognise them,
/// never more than a living person's birth year.
fn brief(tree: &Tree, id: &str) -> Value {
    let Some(p) = tree.people.get(id) else {
        return Value::Null;
    };
    let name = |id: &Option<String>| {
        id.as_ref()
            .and_then(|i| tree.people.get(i))
            .map(|x| x.facts.name.clone())
    };
    let living = p.facts.living(this_year());
    json!({
        "id": id,
        "name": p.facts.name,
        "unknown": p.facts.unknown,
        "sex": p.facts.sex,
        "birth": p.facts.birth.map(|b| if living { b.year_only() } else { b }),
        "death": p.facts.death,
        "birthplace": if living { "" } else { &p.facts.birthplace },
        "father": name(&p.father),
        "mother": name(&p.mother),
        "spouses": spouses(tree, id)
            .filter_map(|s| tree.people.get(s))
            .map(|s| s.facts.name.clone())
            .collect::<Vec<_>>(),
    })
}

impl Accounts {
    /// Makes a code another family's reviewer can use to ask for a connection. Sharing it is this
    /// family's yes to comparing.
    ///
    /// # Errors
    ///
    /// Not a reviewer (403), or the database failed.
    pub async fn create_connect_code(&self, user: &str, tree: &str) -> Result<Value, AccountError> {
        use jiff::ToSpan as _;
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = reviewer(&tx, tree, user).await?;
        let code = opaque_token();
        let expires = now() + (CODE_DAYS * 24).hours();
        tx.execute(
            "INSERT INTO family_invites (id, tree_id, token_hash, role, inviter_name, uses_left, expires_at) VALUES ($1, $2, $3, 'connect', $4, 3, $5)",
            &[&new_id(), &tree, &hash_token(&code), &me.name, &sys(expires)],
        )
        .await?;
        tx.commit().await?;
        Ok(json!({ "code": code, "expires_at": iso_z(expires) }))
    }

    /// Asks another family to connect: with their code (they already agreed to compare), or by a tree
    /// that is public or lets other families find it.
    ///
    /// # Errors
    ///
    /// Not a reviewer (403), a wrong code (400), not findable (404), already asked (409), or the
    /// database failed.
    pub async fn ask_family_link(
        &self,
        user: &str,
        tree: &str,
        code: Option<&str>,
        other: Option<&str>,
    ) -> Result<Value, AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        reviewer(&tx, tree, user).await?;
        let (other, status): (String, &str) = if let Some(code) = code {
            let row = tx
                .query_opt(
                    "UPDATE family_invites SET uses_left = uses_left - 1 WHERE token_hash = $1 AND role = 'connect'
                     AND expires_at > now() AND uses_left > 0 RETURNING tree_id",
                    &[&hash_token(code.trim())],
                )
                .await?
                .ok_or_else(bad_invite)?;
            (row.get(0), "comparing")
        } else {
            let id = other.ok_or_else(not_found)?;
            let row = tx
                .query_opt(
                    "SELECT id FROM family_trees WHERE id = $1 AND (visibility = 'public' OR discoverable)",
                    &[&id],
                )
                .await?
                .ok_or_else(not_found)?;
            (row.get(0), "asked")
        };
        if other == tree {
            return Err(AccountError::Unprocessable("same_tree".to_owned()));
        }
        let id = new_id();
        let made = tx
            .execute(
                "INSERT INTO family_links (id, tree_a, tree_b, status) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING",
                &[&id, &tree, &other, &status],
            )
            .await?;
        if made == 0 {
            return Err(AccountError::Conflict("already_linked".to_owned()));
        }
        tx.commit().await?;
        self.tell(&other, Audience::Reviewers, Notice::ConnectAsked, user);
        Ok(json!({ "id": id, "status": status }))
    }

    /// A tree's links, with the people proposed as the same in each.
    ///
    /// # Errors
    ///
    /// Not a reviewer (403), or the database failed.
    pub async fn family_links(&self, user: &str, tree: &str) -> Result<Value, AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        reviewer(&tx, tree, user).await?;
        let mine = Arc::new(load(&tx, tree).await?);
        let mut out = Vec::new();
        // Scored once the transaction is over: (place in `out`, their tree, people already paired).
        let mut to_score = Vec::new();
        for row in tx
            .query(
                "SELECT l.id, l.tree_a, l.tree_b, l.status, t.name FROM family_links l
                 JOIN family_trees t ON t.id = CASE WHEN l.tree_a = $1 THEN l.tree_b ELSE l.tree_a END
                 WHERE $1 IN (l.tree_a, l.tree_b) AND l.status <> 'ended' ORDER BY l.created_at",
                &[&tree],
            )
            .await?
        {
            let l = Link {
                id: row.get(0),
                tree_a: row.get(1),
                tree_b: row.get(2),
                status: row.get(3),
            };
            let asked_by_us = l.tree_a == tree;
            // Until they agree, the family that was asked may not know the other, nor it them.
            if l.status == "asked" {
                out.push(json!({
                    "id": l.id, "status": l.status, "ours": asked_by_us,
                    "name": if asked_by_us { Value::Null } else { json!(row.get::<_, String>(4)) },
                    "pairs": [], "suggested": [],
                }));
                continue;
            }
            let theirs = Arc::new(load(&tx, l.other(tree)).await?);
            let (here, there) = l.columns(tree);
            let mut paired = BTreeSet::new();
            let mut pairs = Vec::new();
            for p in tx
                .query(
                    &format!(
                        "SELECT id, person_{here}, person_{there}, by_{here}, by_{there}, status FROM family_pairs
                         WHERE link_id = $1 AND status <> 'ended' ORDER BY created_at"
                    ),
                    &[&l.id],
                )
                .await?
            {
                let (a, b): (String, String) = (p.get(1), p.get(2));
                paired.insert(a.clone());
                paired.insert(b.clone());
                pairs.push(json!({
                    "id": p.get::<_, String>(0),
                    "mine": brief(&mine, &a),
                    "theirs": brief(&theirs, &b),
                    "ok_mine": p.get::<_, Option<String>>(3),
                    "ok_theirs": p.get::<_, Option<String>>(4),
                    "joined": p.get::<_, String>(5) == "joined",
                }));
            }
            let people: Vec<Value> = theirs
                .people
                .iter()
                .filter(|(_, p)| !p.facts.unknown)
                .map(|(id, _)| brief(&theirs, id))
                .collect();
            out.push(json!({
                "id": l.id, "status": l.status, "ours": asked_by_us, "name": row.get::<_, String>(4),
                "pairs": pairs, "suggested": [], "people": people,
            }));
            to_score.push((out.len() - 1, theirs, paired));
        }
        tx.commit().await?;
        drop(c);
        for (at, theirs, paired) in to_score {
            let suggested: Vec<Value> = likely_off_workers(Arc::clone(&mine), Arc::clone(&theirs))
                .await
                .into_iter()
                .filter(|(a, b, _)| !paired.contains(a) && !paired.contains(b))
                .map(|(a, b, score)| {
                    json!({ "mine": brief(&mine, &a), "theirs": brief(&theirs, &b), "score": score })
                })
                .collect();
            out[at]["suggested"] = json!(suggested);
        }
        Ok(json!(out))
    }

    /// Agrees to compare, or ends a link. Ending one closes every pair; nothing else changes, since
    /// nothing was ever merged.
    ///
    /// # Errors
    ///
    /// Not a reviewer, or agreeing to one's own request (403); unknown (404); or the database failed.
    pub async fn act_on_family_link(
        &self,
        user: &str,
        tree: &str,
        id: &str,
        action: LinkAction,
    ) -> Result<(), AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        reviewer(&tx, tree, user).await?;
        let l = link(&tx, tree, id).await?;
        let status = match action {
            LinkAction::Agree if l.status == "asked" && l.tree_b == tree => "comparing",
            LinkAction::Agree => return Err(not_allowed()),
            LinkAction::End => "ended",
        };
        tx.execute(
            "UPDATE family_links SET status = $2 WHERE id = $1",
            &[&l.id, &status],
        )
        .await?;
        if action == LinkAction::End {
            tx.execute(
                "UPDATE family_pairs SET status = 'ended' WHERE link_id = $1",
                &[&l.id],
            )
            .await?;
        }
        tx.commit().await?;
        if action == LinkAction::Agree {
            self.tell(
                l.other(tree),
                Audience::Reviewers,
                Notice::ConnectAsked,
                user,
            );
        }
        Ok(())
    }

    /// Proposes that two people are the same, which is this family's yes.
    ///
    /// # Errors
    ///
    /// Not a reviewer (403), not comparing or not in the trees (404), already paired (409), or the
    /// database failed.
    pub async fn propose_family_pair(
        &self,
        user: &str,
        tree: &str,
        id: &str,
        mine: &str,
        theirs: &str,
    ) -> Result<(), AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = reviewer(&tx, tree, user).await?;
        let l = link(&tx, tree, id).await?;
        if !matches!(l.status.as_str(), "comparing" | "connected") {
            return Err(not_found());
        }
        let here = load(&tx, tree).await?;
        let there = load(&tx, l.other(tree)).await?;
        let (Some(a), Some(b)) = (here.people.get(mine), there.people.get(theirs)) else {
            return Err(not_found());
        };
        let (sa, sb) = (a.facts.sex, b.facts.sex);
        if sa != sb && sa != Sex::Unknown && sb != Sex::Unknown {
            return Err(AccountError::Unprocessable("wrong_sex".to_owned()));
        }
        // Nobody is two people of the other tree, and generations must stay in order: a pair may
        // not make one person both above and below another shared one.
        let (ours, other) = l.columns(tree);
        let existing: HashMap<String, String> = tx
            .query(
                &format!("SELECT person_{ours}, person_{other} FROM family_pairs WHERE link_id = $1 AND status <> 'ended'"),
                &[&l.id],
            )
            .await?
            .iter()
            .map(|r| (r.get(0), r.get(1)))
            .collect();
        if existing.contains_key(mine) || existing.values().any(|v| v == theirs) {
            return Err(AccountError::Conflict("already_linked".to_owned()));
        }
        for (x, y) in &existing {
            if (here.is_ancestor_or_self(x, mine) && there.is_ancestor_or_self(theirs, y))
                || (here.is_ancestor_or_self(mine, x) && there.is_ancestor_or_self(y, theirs))
            {
                return Err(AccountError::Unprocessable("own_ancestor".to_owned()));
            }
        }
        tx.execute(
            &format!("INSERT INTO family_pairs (id, link_id, person_{ours}, person_{other}, by_{ours}, status) VALUES ($1, $2, $3, $4, $5, 'proposed')"),
            &[&new_id(), &l.id, &mine, &theirs, &me.name],
        )
        .await?;
        tx.commit().await?;
        self.tell(
            l.other(tree),
            Audience::Reviewers,
            Notice::ConnectAsked,
            user,
        );
        Ok(())
    }

    /// Approves a pair the other family proposed, or ends one. The trees are connected from their
    /// first approved pair to their last.
    ///
    /// # Errors
    ///
    /// Not a reviewer (403), unknown (404), or the database failed.
    pub async fn act_on_family_pair(
        &self,
        user: &str,
        tree: &str,
        id: &str,
        pair: &str,
        action: PairAction,
    ) -> Result<(), AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = reviewer(&tx, tree, user).await?;
        let l = link(&tx, tree, id).await?;
        let (here, there) = l.columns(tree);
        let sql = match action {
            PairAction::Approve => format!(
                "UPDATE family_pairs SET by_{here} = COALESCE(by_{here}, $3),
                 status = CASE WHEN by_{there} IS NOT NULL THEN 'joined' ELSE status END WHERE id = $1 AND link_id = $2 AND status = 'proposed'"
            ),
            PairAction::End => {
                "UPDATE family_pairs SET status = CASE WHEN $3 = '' THEN status ELSE 'ended' END WHERE id = $1 AND link_id = $2 AND status <> 'ended'".to_owned()
            }
        };
        let n = tx.execute(&sql, &[&pair, &l.id, &me.name]).await?;
        if n == 0 {
            return Err(not_found());
        }
        let joined: i64 = tx
            .query_one(
                "SELECT count(*) FROM family_pairs WHERE link_id = $1 AND status = 'joined'",
                &[&l.id],
            )
            .await?
            .get(0);
        let status = if joined > 0 { "connected" } else { "comparing" };
        tx.execute(
            "UPDATE family_links SET status = $2 WHERE id = $1",
            &[&l.id, &status],
        )
        .await?;
        tx.commit().await?;
        if status == "connected" && l.status != "connected" {
            self.tell(tree, Audience::Reviewers, Notice::Connected, user);
            self.tell(l.other(tree), Audience::Reviewers, Notice::Connected, user);
        }
        Ok(())
    }

    /// Other families' trees that may share people with this one: the public ones by name, and how
    /// many match in those that only let themselves be found.
    ///
    /// # Errors
    ///
    /// Not a reviewer (403), or the database failed.
    pub async fn family_suggestions(&self, user: &str, tree: &str) -> Result<Value, AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        reviewer(&tx, tree, user).await?;
        let mine = Arc::new(load(&tx, tree).await?);
        let thars: BTreeSet<String> = mine
            .people
            .values()
            .map(|p| sound(&p.facts.thar))
            .filter(|t| t.len() > 2)
            .collect();
        let rows = tx
            .query(
                "SELECT t.id, t.name, t.thar, t.visibility FROM family_trees t
                 WHERE t.id <> $1 AND (t.visibility = 'public' OR t.discoverable) AND t.visibility <> 'suspended'
                 AND NOT EXISTS (SELECT 1 FROM family_links l WHERE l.status <> 'ended'
                     AND LEAST(l.tree_a, l.tree_b) = LEAST(t.id, $1) AND GREATEST(l.tree_a, l.tree_b) = GREATEST(t.id, $1))
                 ORDER BY t.created_at DESC LIMIT $2",
                &[&tree, &LOOKED_AT],
            )
            .await?;
        tx.commit().await?;
        drop(c);
        let mut out = Vec::new();
        // Each tree is read in its own short transaction and compared after it ends.
        for row in rows
            .iter()
            .filter(|row| thars.contains(&sound(row.get(2))))
            .take(COMPARED_TREES)
        {
            let id: String = row.get(0);
            let theirs = {
                let mut c = self.client().await?;
                let tx = c.transaction().await?;
                let theirs = load(&tx, &id).await?;
                tx.commit().await?;
                Arc::new(theirs)
            };
            let matches = likely_off_workers(Arc::clone(&mine), theirs).await.len();
            if matches > 0 {
                let public = row.get::<_, &str>(3) == "public";
                out.push(json!({
                    "tree": id,
                    "name": if public { json!(row.get::<_, String>(1)) } else { Value::Null },
                    "matches": matches,
                }));
            }
        }
        Ok(json!(out))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::family::tree::{Era, Facts, Op, PastDate, Precision, Relation};

    #[test]
    fn names_compare_as_they_sound() {
        for (a, b) in [
            ("ढकाल", "Dhakal"),
            ("अधिकारी", "Adhikari"),
            ("राम", "Ram"),
            ("विष्णु", "Vishnu"),
            ("गीता", "Geeta"),
            ("नारायण", "Narayan"),
        ] {
            assert!(
                apart(&sound(a), &sound(b)) <= 0.2,
                "{a} {b}: {} {}",
                sound(a),
                sound(b)
            );
        }
        assert!(
            apart(&sound("Hari"), &sound("Gopal")) > 0.5,
            "different people"
        );
    }

    fn add(
        id: &str,
        relation: Relation,
        anchor: Option<&str>,
        name: &str,
        sex: Sex,
        year: Option<i16>,
    ) -> Op {
        Op::Add {
            id: id.into(),
            relation,
            anchor: anchor.map(Into::into),
            other_parent: None,
            shares: None,
            existing: None,
            parent_of: Vec::new(),
            facts: Facts {
                name: name.into(),
                sex,
                birth: year.map(|year| PastDate {
                    era: Era::Ad,
                    year,
                    month: None,
                    day: None,
                    precision: Precision::About,
                }),
                ..Facts::default()
            },
            order: None,
        }
    }

    fn grow(ops: &[Op]) -> Tree {
        ops.iter()
            .fold(Tree::default(), |t, op| t.apply(op).expect("valid").0)
    }

    #[test]
    fn a_name_alone_is_never_a_match() {
        let ours = grow(&[
            add(
                "g",
                Relation::Root,
                None,
                "Gita Dhakal",
                Sex::Female,
                Some(1955),
            ),
            add("n", Relation::Spouse, Some("g"), "Narayan", Sex::Male, None),
        ]);
        let same = grow(&[
            add(
                "x",
                Relation::Root,
                None,
                "गीता अधिकारी",
                Sex::Female,
                Some(1956),
            ),
            add("y", Relation::Spouse, Some("x"), "नारायण", Sex::Male, None),
            add("h", Relation::Father, Some("x"), "Hari", Sex::Male, None),
        ]);
        let best = likely(&ours, &same);
        assert_eq!(
            best.first().map(|(a, b, _)| (a.as_str(), b.as_str())),
            Some(("g", "x")),
            "name, year and husband agree"
        );
        let stranger = grow(&[add("z", Relation::Root, None, "Gita", Sex::Female, None)]);
        assert!(likely(&ours, &stranger).is_empty(), "only the name agrees");
        let older = grow(&[
            add("z", Relation::Root, None, "Gita", Sex::Female, Some(1890)),
            add("w", Relation::Spouse, Some("z"), "Narayan", Sex::Male, None),
        ]);
        assert!(
            !likely(&ours, &older).iter().any(|(a, ..)| a == "g"),
            "born two generations earlier"
        );
    }

    #[test]
    fn two_big_trees_of_one_name_stay_bounded() {
        // Everyone alike by name: the worst case, minutes of CPU per request before the cap.
        let crowd = |prefix: &str| Tree {
            people: (0..3_000)
                .map(|i| {
                    let person = Person {
                        father: None,
                        mother: None,
                        order: 0,
                        facts: Facts {
                            name: "Ram Dhakal".into(),
                            sex: Sex::Male,
                            ..Facts::default()
                        },
                        version: 1,
                    };
                    (format!("{prefix}{i}"), person)
                })
                .collect(),
            unions: std::collections::BTreeMap::new(),
        };
        let started = std::time::Instant::now();
        let found = likely(&crowd("a"), &crowd("b"));
        assert!(found.len() <= SUGGESTED);
        assert!(started.elapsed().as_secs() < 30, "{:?}", started.elapsed());
    }
}
