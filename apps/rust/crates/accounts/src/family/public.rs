//! Public trees: anyone may look, signed-in people may send changes, and nothing is public until the
//! site's admin agrees. Reports, blocks and the admin's answers are here too.

use serde_json::{Value, json};

use super::{
    notify::{Audience, Notice},
    store::{Role, limited, member, not_allowed, not_found, visitor},
    tree::RuleError,
};
use crate::{
    AccountError, Accounts,
    db::{iso_z, new_id, ts},
};

/// Trees listed per search.
const LISTED: i64 = 50;
/// Most open reports one account may have.
const MAX_REPORTS: i64 = 20;

/// Who may see a tree.
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Wish {
    /// Members only.
    Private,
    /// Everyone, once the admin agrees.
    Public,
}

/// The admin's answer.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Ruling {
    /// Makes a requested tree public.
    Approve,
    /// Keeps a requested tree private.
    Refuse,
    /// Takes a tree down; it cannot be requested again.
    Suspend,
}

impl Accounts {
    /// Asks for a tree to be public, makes it private again, or lets other families find it.
    ///
    /// # Errors
    ///
    /// Not the owner, or the tree was taken down (403), or the database failed.
    pub async fn set_family_visibility(
        &self,
        user: &str,
        tree: &str,
        wish: Option<Wish>,
        discoverable: Option<bool>,
    ) -> Result<(), AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = member(&tx, tree, user).await?;
        if me.role != Role::Owner {
            return Err(not_allowed());
        }
        if let Some(wish) = wish {
            let sql = match wish {
                Wish::Private => {
                    "UPDATE family_trees SET visibility = 'private' WHERE id = $1 AND visibility <> 'suspended'"
                }
                Wish::Public => {
                    "UPDATE family_trees SET visibility = 'requested' WHERE id = $1 AND visibility = 'private'"
                }
            };
            let n = tx.execute(sql, &[&tree]).await?;
            if n == 0 && wish == Wish::Public {
                return Err(not_allowed());
            }
        }
        if let Some(on) = discoverable {
            tx.execute(
                "UPDATE family_trees SET discoverable = $2 WHERE id = $1",
                &[&tree, &on],
            )
            .await?;
        }
        let facts = if wish == Some(Wish::Public) {
            let (tree_line, owner) = tree_facts(&tx, tree).await?;
            Some(vec![("Tree", tree_line), ("Asked by", owner)])
        } else {
            None
        };
        tx.commit().await?;
        if let Some(facts) = facts {
            self.tell_admins("A family tree asks to be public", facts);
        }
        Ok(())
    }

    /// One email to the site's own inbox (not each admin's), with the facts the admin needs to act.
    fn tell_admins(&self, title: &str, facts: Vec<(&'static str, String)>) {
        let to = crate::emailer::support_inbox();
        let shown: Vec<Value> = facts.iter().map(|(k, v)| json!([k, v])).collect();
        if !self.capture(json!({ "kind": "admin", "to": to, "text": title, "facts": shown })) {
            let (acc, title) = (self.clone(), title.to_owned());
            tokio::spawn(async move {
                acc.send_admin_notice(&title, &facts, "/admin/banshabali")
                    .await;
            });
        }
    }

    /// Public trees whose name, family name or place holds `query`.
    ///
    /// # Errors
    ///
    /// The database failed.
    pub async fn public_family_trees(&self, query: &str) -> Result<Value, AccountError> {
        let like = format!(
            "%{}%",
            query
                .trim()
                .chars()
                .take(80)
                .collect::<String>()
                .replace('\\', "\\\\")
                .replace('%', "\\%")
                .replace('_', "\\_")
        );
        let c = self.client().await?;
        Ok(c.query(
            "SELECT t.id, t.name, t.thar, t.gotra, t.multhalo, (SELECT count(*) FROM family_people p WHERE p.tree_id = t.id)
             FROM family_trees t WHERE t.visibility = 'public' AND (t.name || ' ' || t.thar || ' ' || t.gotra || ' ' || t.multhalo) ILIKE $1
             ORDER BY 6 DESC, t.name LIMIT $2",
            &[&like, &LISTED],
        )
        .await?
        .iter()
        .map(|r| {
            json!({
                "id": r.get::<_, String>(0),
                "name": r.get::<_, String>(1),
                "thar": r.get::<_, String>(2),
                "gotra": r.get::<_, String>(3),
                "multhalo": r.get::<_, String>(4),
                "people": r.get::<_, i64>(5),
            })
        })
        .collect())
    }

    /// A public tree for someone signed out: no living person, no members, nothing waiting.
    ///
    /// # Errors
    ///
    /// Not public (404), or the database failed.
    pub async fn public_family_tree(&self, tree: &str) -> Result<Value, AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        self.need_public(&tx, tree).await?;
        self.tree_out(&tx, tree, &visitor(), "").await
    }

    /// A public tree's approved files and sources, of people who have died.
    ///
    /// # Errors
    ///
    /// Not public (404), or the database failed.
    pub async fn public_family_evidence(&self, tree: &str) -> Result<Value, AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        self.need_public(&tx, tree).await?;
        self.evidence_out(&tx, tree, &visitor(), "").await
    }

    async fn need_public(
        &self,
        tx: &tokio_postgres::Transaction<'_>,
        tree: &str,
    ) -> Result<(), AccountError> {
        tx.query_opt(
            "SELECT 1 FROM family_trees WHERE id = $1 AND visibility = 'public'",
            &[&tree],
        )
        .await?
        .map(|_| ())
        .ok_or_else(not_found)
    }

    /// Tells the site something in a tree should not be there.
    ///
    /// # Errors
    ///
    /// Cannot see the tree (404), no reason (422), too many (429), or the database failed.
    pub async fn report_family_tree(
        &self,
        user: &str,
        tree: &str,
        reason: &str,
    ) -> Result<(), AccountError> {
        let reason = limited(reason, 1000)?;
        if reason.is_empty() {
            return Err(RuleError::NameRequired.into());
        }
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        member(&tx, tree, user).await?;
        let open: i64 = tx
            .query_one(
                "SELECT count(*) FROM family_reports WHERE user_id = $1 AND status = 'open'",
                &[&user],
            )
            .await?
            .get(0);
        if open >= MAX_REPORTS {
            return Err(AccountError::TooManyRequests);
        }
        tx.execute(
            "INSERT INTO family_reports (id, tree_id, user_id, reason, status) VALUES ($1, $2, $3, $4, 'open')",
            &[&new_id(), &tree, &user, &reason],
        )
        .await?;
        let (tree_line, owner) = tree_facts(&tx, tree).await?;
        let by = tx
            .query_one(
                "SELECT u.email, m.name, m.role FROM users u LEFT JOIN family_members m ON m.tree_id = $1 AND m.user_id = u.id WHERE u.id = $2",
                &[&tree, &user],
            )
            .await?;
        let by = who(by.get(1), by.get(2), &by.get::<_, String>(0));
        tx.commit().await?;
        self.tell_admins(
            "A family tree was reported",
            vec![
                ("Tree", tree_line),
                ("Reported by", by),
                ("Owner", owner),
                ("What they ask", reason),
            ],
        );
        Ok(())
    }

    /// Blocks whoever sent a change from this tree, and drops what they have waiting. A member is
    /// taken out of the family.
    ///
    /// # Errors
    ///
    /// Not a reviewer, or against an owner or oneself (403); unknown (404); or the database failed.
    pub async fn block_family_sender(
        &self,
        user: &str,
        tree: &str,
        change: &str,
    ) -> Result<(), AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        let me = member(&tx, tree, user).await?;
        if !me.role.reviews() {
            return Err(not_allowed());
        }
        let row = tx
            .query_opt(
                "SELECT c.user_id, c.user_name, m.role FROM
                   (SELECT id, tree_id, user_id, user_name FROM family_changes UNION ALL
                    SELECT id, tree_id, user_id, user_name FROM family_media UNION ALL
                    SELECT id, tree_id, user_id, user_name FROM family_sources) c
                 LEFT JOIN family_members m ON m.tree_id = c.tree_id AND m.user_id = c.user_id
                 WHERE c.id = $1 AND c.tree_id = $2 AND c.user_id IS NOT NULL",
                &[&change, &tree],
            )
            .await?
            .ok_or_else(not_found)?;
        let who: String = row.get(0);
        let role = row.get::<_, Option<String>>(2);
        let above = matches!(role.as_deref(), Some("owner"))
            || (me.role != Role::Owner && role.as_deref() == Some("reviewer"));
        if who == user || above {
            return Err(not_allowed());
        }
        tx.execute(
            "INSERT INTO family_blocks (tree_id, user_id, user_name) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING",
            &[&tree, &who, &row.get::<_, String>(1)],
        )
        .await?;
        tx.execute(
            "DELETE FROM family_members WHERE tree_id = $1 AND user_id = $2",
            &[&tree, &who],
        )
        .await?;
        for table in ["family_changes", "family_media", "family_sources"] {
            tx.execute(
                &format!(
                    "DELETE FROM {table} WHERE tree_id = $1 AND user_id = $2 AND status = 'pending'"
                ),
                &[&tree, &who],
            )
            .await?;
        }
        tx.commit().await?;
        self.sweep_media().await;
        Ok(())
    }

    /// Who is blocked.
    ///
    /// # Errors
    ///
    /// Not a reviewer (403), or the database failed.
    pub async fn family_blocks(&self, user: &str, tree: &str) -> Result<Value, AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        if !member(&tx, tree, user).await?.role.reviews() {
            return Err(not_allowed());
        }
        Ok(tx
            .query(
                "SELECT user_id, user_name FROM family_blocks WHERE tree_id = $1 ORDER BY user_name",
                &[&tree],
            )
            .await?
            .iter()
            .map(|r| json!({ "id": r.get::<_, String>(0), "name": r.get::<_, String>(1) }))
            .collect())
    }

    /// Lets someone in again.
    ///
    /// # Errors
    ///
    /// Not a reviewer (403), or the database failed.
    pub async fn unblock_family_sender(
        &self,
        user: &str,
        tree: &str,
        who: &str,
    ) -> Result<(), AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        if !member(&tx, tree, user).await?.role.reviews() {
            return Err(not_allowed());
        }
        tx.execute(
            "DELETE FROM family_blocks WHERE tree_id = $1 AND user_id = $2",
            &[&tree, &who],
        )
        .await?;
        tx.commit().await?;
        Ok(())
    }

    /// Turns one's own notices about a tree on or off.
    ///
    /// # Errors
    ///
    /// The database failed.
    pub async fn set_family_notices(
        &self,
        user: &str,
        tree: &str,
        on: Notices,
    ) -> Result<(), AccountError> {
        let c = self.client().await?;
        c.execute(
            "UPDATE family_members SET notices = $3 WHERE tree_id = $1 AND user_id = $2",
            &[&tree, &user, &(on == Notices::On)],
        )
        .await?;
        Ok(())
    }

    // ── the site's admin ────────────────────────────────────────────────────

    /// What waits for the admin: requests, reports, and what is public now.
    ///
    /// # Errors
    ///
    /// The database failed.
    pub async fn admin_family(&self) -> Result<Value, AccountError> {
        let c = self.client().await?;
        let trees: Vec<Value> = c
            .query(
                "SELECT t.id, t.name, t.thar, t.visibility, (SELECT count(*) FROM family_people p WHERE p.tree_id = t.id), t.created_at
                 FROM family_trees t WHERE t.visibility <> 'private' OR EXISTS (SELECT 1 FROM family_reports r WHERE r.tree_id = t.id AND r.status = 'open')
                 ORDER BY t.visibility = 'requested' DESC, t.created_at DESC LIMIT 500",
                &[],
            )
            .await?
            .iter()
            .map(|r| {
                json!({
                    "id": r.get::<_, String>(0),
                    "name": r.get::<_, String>(1),
                    "thar": r.get::<_, String>(2),
                    "visibility": r.get::<_, String>(3),
                    "people": r.get::<_, i64>(4),
                    "created_at": iso_z(ts(r.get(5))),
                })
            })
            .collect();
        let reports: Vec<Value> = c
            .query(
                "SELECT r.id, r.tree_id, t.name, r.reason, r.created_at, t.thar, t.visibility,
                   (SELECT count(*) FROM family_people p WHERE p.tree_id = t.id),
                   u.email, m.name, m.role, o.name, ou.email
                 FROM family_reports r JOIN family_trees t ON t.id = r.tree_id
                 LEFT JOIN users u ON u.id = r.user_id
                 LEFT JOIN family_members m ON m.tree_id = r.tree_id AND m.user_id = r.user_id
                 LEFT JOIN LATERAL (SELECT user_id, name FROM family_members WHERE tree_id = t.id AND role = 'owner' ORDER BY created_at LIMIT 1) o ON true
                 LEFT JOIN users ou ON ou.id = o.user_id
                 WHERE r.status = 'open' ORDER BY r.created_at LIMIT 500",
                &[],
            )
            .await?
            .iter()
            .map(|r| {
                json!({
                    "id": r.get::<_, String>(0),
                    "tree": r.get::<_, String>(1),
                    "name": r.get::<_, String>(2),
                    "reason": r.get::<_, String>(3),
                    "created_at": iso_z(ts(r.get(4))),
                    "thar": r.get::<_, String>(5),
                    "visibility": r.get::<_, String>(6),
                    "people": r.get::<_, i64>(7),
                    "by": { "email": r.get::<_, Option<String>>(8), "name": r.get::<_, Option<String>>(9), "role": r.get::<_, Option<String>>(10) },
                    "owner": { "name": r.get::<_, Option<String>>(11), "email": r.get::<_, Option<String>>(12) },
                })
            })
            .collect();
        Ok(json!({ "trees": trees, "reports": reports }))
    }

    /// What the admin checks before making a tree public: exactly what the public would see.
    ///
    /// # Errors
    ///
    /// Unknown (404), or the database failed.
    pub async fn admin_family_preview(&self, tree: &str) -> Result<Value, AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        tx.query_opt("SELECT 1 FROM family_trees WHERE id = $1", &[&tree])
            .await?
            .ok_or_else(not_found)?;
        self.tree_out(&tx, tree, &visitor(), "").await
    }

    /// The admin's answer about a tree.
    ///
    /// # Errors
    ///
    /// Nothing to answer (404), or the database failed.
    pub async fn rule_family_tree(&self, tree: &str, ruling: Ruling) -> Result<(), AccountError> {
        let c = self.client().await?;
        let (to, from) = match ruling {
            Ruling::Approve => ("public", "requested"),
            Ruling::Refuse => ("private", "requested"),
            Ruling::Suspend => ("suspended", ""),
        };
        let n = c
            .execute(
                "UPDATE family_trees SET visibility = $2 WHERE id = $1 AND ($3 = '' OR visibility = $3)",
                &[&tree, &to, &from],
            )
            .await?;
        if n == 0 {
            return Err(not_found());
        }
        if ruling == Ruling::Suspend {
            c.execute(
                "UPDATE family_reports SET status = 'closed' WHERE tree_id = $1",
                &[&tree],
            )
            .await?;
        } else if ruling == Ruling::Approve {
            self.tell(tree, Audience::Reviewers, Notice::Public, "");
        }
        Ok(())
    }

    /// Closes a report.
    ///
    /// # Errors
    ///
    /// The database failed.
    pub async fn close_family_report(&self, report: &str) -> Result<(), AccountError> {
        let c = self.client().await?;
        c.execute(
            "UPDATE family_reports SET status = 'closed' WHERE id = $1",
            &[&report],
        )
        .await?;
        Ok(())
    }
}

/// "Name (role) · email", or the email alone for someone who is not a member.
fn who(name: Option<String>, role: Option<String>, email: &str) -> String {
    match (name, role) {
        (Some(name), Some(role)) => format!("{name} ({role}) · {email}"),
        _ => format!("{email} (not a member)"),
    }
}

/// The tree in one line (name, family name, people, who may see it) and its first owner.
async fn tree_facts(
    tx: &tokio_postgres::Transaction<'_>,
    tree: &str,
) -> Result<(String, String), AccountError> {
    let r = tx
        .query_one(
            "SELECT t.name, t.thar, t.visibility, (SELECT count(*) FROM family_people p WHERE p.tree_id = t.id),
               o.name, u.email
             FROM family_trees t
             LEFT JOIN LATERAL (SELECT user_id, name FROM family_members WHERE tree_id = t.id AND role = 'owner' ORDER BY created_at LIMIT 1) o ON true
             LEFT JOIN users u ON u.id = o.user_id
             WHERE t.id = $1",
            &[&tree],
        )
        .await?;
    let thar: String = r.get(1);
    let line = [
        r.get::<_, String>(0),
        thar,
        format!("{} people", r.get::<_, i64>(3)),
        r.get::<_, String>(2),
    ]
    .into_iter()
    .filter(|s| !s.is_empty())
    .collect::<Vec<_>>()
    .join(" · ");
    let owner = match (r.get::<_, Option<String>>(4), r.get::<_, Option<String>>(5)) {
        (Some(name), Some(email)) => format!("{name} · {email}"),
        _ => "none".to_owned(),
    };
    Ok((line, owner))
}

/// A member's own notices.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Notices {
    /// Push and email.
    On,
    /// Neither.
    Off,
}
