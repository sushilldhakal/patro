//! Telling relatives what happened in a tree: a push to their phones, and email for what needs them.
//! No message names anyone in the tree, since it may show on a locked screen.

use serde_json::{Value, json};

use crate::{AccountError, Accounts};

const PUSH_URL: &str = "https://exp.host/--/api/v2/push/send";
/// Expo takes at most this many messages at once.
const PUSH_BATCH: usize = 100;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Lang {
    Ne,
    En,
}

/// What happened.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Notice {
    /// Something waits for a reviewer.
    Waiting,
    /// What you sent was approved.
    Approved,
    /// What you sent was turned down.
    Rejected,
    /// Someone says they are a person in the tree.
    Claim,
    /// Your own place in the tree was confirmed.
    ClaimApproved,
    /// A relative joined.
    Joined,
    /// Another family asks to connect.
    ConnectAsked,
    /// The families are connected.
    Connected,
    /// The site made the tree public.
    Public,
}

impl Notice {
    const fn text(self, lang: Lang) -> &'static str {
        match (self, lang) {
            (Self::Waiting, Lang::Ne) => "स्वीकृति गर्न नयाँ जानकारी आएको छ।",
            (Self::Waiting, Lang::En) => "New information is waiting for approval.",
            (Self::Approved, Lang::Ne) => "तपाईंले पठाएको जानकारी स्वीकृत भयो।",
            (Self::Approved, Lang::En) => "What you sent was approved.",
            (Self::Rejected, Lang::Ne) => "तपाईंले पठाएको जानकारी स्वीकृत भएन। कारण हेर्नुहोस्।",
            (Self::Rejected, Lang::En) => "What you sent was not approved. See why.",
            (Self::Claim, Lang::Ne) => "एक आफन्तले वृक्षमा आफ्नो ठाउँ चिनाउनुभएको छ।",
            (Self::Claim, Lang::En) => "A relative says they are a person in the tree.",
            (Self::ClaimApproved, Lang::Ne) => "वृक्षमा तपाईंको ठाउँ पक्का भयो।",
            (Self::ClaimApproved, Lang::En) => "Your place in the tree was confirmed.",
            (Self::Joined, Lang::Ne) => "नयाँ आफन्त सामेल हुनुभयो।",
            (Self::Joined, Lang::En) => "A relative joined.",
            (Self::ConnectAsked, Lang::Ne) => "अर्को परिवारले वंशावली जोड्न अनुरोध गरेको छ।",
            (Self::ConnectAsked, Lang::En) => "Another family asks to connect trees.",
            (Self::Connected, Lang::Ne) => "दुई परिवारको वंशावली जोडियो।",
            (Self::Connected, Lang::En) => "Two family trees are now connected.",
            (Self::Public, Lang::Ne) => "वंशावली सार्वजनिक भयो।",
            (Self::Public, Lang::En) => "The family tree is now public.",
        }
    }

    /// Whether it needs someone to act, so it is worth an email too.
    const fn emails(self) -> bool {
        matches!(
            self,
            Self::Waiting | Self::Claim | Self::ConnectAsked | Self::Public
        )
    }
}

/// Who is told.
#[derive(Debug, Clone)]
pub enum Audience {
    /// The owner and reviewers.
    Reviewers,
    /// One account.
    User(String),
}

impl Accounts {
    /// Tells `audience`, in the background: a slow or failing push never holds up or undoes the change.
    pub fn tell(&self, tree: &str, audience: Audience, notice: Notice, except: &str) {
        let acc = self.clone();
        let (tree, except) = (tree.to_owned(), except.to_owned());
        tokio::spawn(async move {
            if let Err(e) = acc.deliver(&tree, &audience, notice, &except).await {
                tracing::warn!(error = %e, "family notice not sent");
            }
        });
    }

    async fn deliver(
        &self,
        tree: &str,
        audience: &Audience,
        notice: Notice,
        except: &str,
    ) -> Result<(), AccountError> {
        let c = self.client().await?;
        let Some(name) = c
            .query_opt("SELECT name FROM family_trees WHERE id = $1", &[&tree])
            .await?
            .map(|r| r.get::<_, String>(0))
        else {
            return Ok(());
        };
        let only = match audience {
            Audience::User(id) => id.as_str(),
            Audience::Reviewers => "",
        };
        // An account that is not a member (a public contributor, or an admin's answer) has no
        // setting of its own; a member may have turned notices off.
        let people = c
            .query(
                "SELECT u.id, u.email, u.is_verified FROM users u LEFT JOIN family_members m ON m.user_id = u.id AND m.tree_id = $1
                 WHERE COALESCE(m.notices, TRUE) AND u.is_active AND u.id <> $3
                 AND CASE WHEN $2 <> '' THEN u.id = $2 ELSE m.role IN ('owner', 'reviewer') END",
                &[&tree, &only, &except],
            )
            .await?;
        let path = format!("/banshabali/{tree}");
        let mut pushes = Vec::new();
        for person in &people {
            let user: String = person.get(0);
            for device in c
                .query(
                    "SELECT push_token, locale FROM devices WHERE user_id = $1",
                    &[&user],
                )
                .await?
            {
                let english = device
                    .get::<_, Option<String>>(1)
                    .is_some_and(|l| l.starts_with("en"));
                let lang = if english { Lang::En } else { Lang::Ne };
                pushes.push(json!({
                    "to": device.get::<_, String>(0),
                    "title": name,
                    "body": notice.text(lang),
                    "sound": "default",
                    "data": { "type": "banshabali", "url": path },
                }));
            }
            if notice.emails() && person.get::<_, bool>(2) {
                let mail = json!({ "kind": "family", "to": person.get::<_, String>(1), "text": notice.text(Lang::En) });
                if !self.capture(mail) {
                    self.send_family_email(&person.get::<_, String>(1), &name, notice, &path)
                        .await;
                }
            }
        }
        drop(c);
        for batch in pushes.chunks(PUSH_BATCH) {
            if !self.capture(json!({ "kind": "push", "messages": batch })) {
                self.push(batch).await?;
            }
        }
        Ok(())
    }

    /// Sends one batch, and forgets phones that no longer have the app.
    async fn push(&self, batch: &[Value]) -> Result<(), AccountError> {
        let answer = self
            .http()
            .post(PUSH_URL)
            .json(batch)
            .send()
            .await
            .and_then(reqwest::Response::error_for_status)
            .map_err(|e| AccountError::Database(format!("push: {e}")))?;
        let answer: Value = common::capped::json(answer, 1 << 20)
            .await
            .map_err(|e| AccountError::Database(format!("push: {e}")))?;
        let gone: Vec<&str> = answer["data"]
            .as_array()
            .into_iter()
            .flatten()
            .zip(batch)
            .filter(|(ticket, _)| ticket["details"]["error"] == "DeviceNotRegistered")
            .filter_map(|(_, message)| message["to"].as_str())
            .collect();
        if !gone.is_empty() {
            let c = self.client().await?;
            c.execute("DELETE FROM devices WHERE push_token = ANY($1)", &[&gone])
                .await?;
        }
        Ok(())
    }

    async fn send_family_email(&self, to: &str, tree: &str, notice: Notice, path: &str) {
        let intro = format!("{}\n{}", notice.text(Lang::Ne), notice.text(Lang::En));
        self.send_notice(to, tree, &intro, path).await;
    }

    /// Whether a tree's queue was empty before this change, so reviewers get one email, not one each.
    pub(super) async fn first_waiting(
        tx: &tokio_postgres::Transaction<'_>,
        tree: &str,
    ) -> Result<bool, AccountError> {
        Ok(tx
            .query_one(
                "SELECT (SELECT count(*) FROM family_changes WHERE tree_id = $1 AND status = 'pending')
                      + (SELECT count(*) FROM family_media WHERE tree_id = $1 AND status = 'pending')
                      + (SELECT count(*) FROM family_sources WHERE tree_id = $1 AND status = 'pending')",
                &[&tree],
            )
            .await?
            .get::<_, i64>(0)
            == 0)
    }
}

/// Tells the reviewers that a queue has begun to fill.
pub(super) fn waiting(acc: &Accounts, tree: &str, by: &str) {
    acc.tell(tree, Audience::Reviewers, Notice::Waiting, by);
}
