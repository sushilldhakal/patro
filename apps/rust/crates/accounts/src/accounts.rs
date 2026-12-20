//! Account use cases (`services/identity/accounts.py` over `engine/identity/accounts.py`).
//!
//! An account is found by its email (stored lower-case) or, for Sign in with
//! Apple, by Apple's subject. A provider that verified the email may create
//! the account or claim an unverified one. A disabled account never gets a
//! session. Refresh tokens are used once (rotated) and all end on a password
//! reset; email links are single-use and expire.

use jiff::{SignedDuration, Timestamp};
use tokio_postgres::Row;

use crate::{
    AccountError, Accounts,
    credentials::{create_access_token, hash_password, hash_token, opaque_token, verify_password},
    db::{iso_z, new_id, now, sys, ts},
};

const VERIFY_TTL: SignedDuration = SignedDuration::from_hours(24);
const RESET_TTL: SignedDuration = SignedDuration::from_hours(1);
/// How long a replaced refresh token still works once, for a client that lost the rotation's reply.
const LOST_REPLY_GRACE: SignedDuration = SignedDuration::from_secs(60);
/// One bcrypt at a time: the production box has two cores, and a burst of sign-ins took both.
static BCRYPT: tokio::sync::Semaphore = tokio::sync::Semaphore::const_new(1);
/// Longest wait for a bcrypt turn: past it the request is refused (429) instead of queueing for minutes.
const BCRYPT_WAIT: std::time::Duration = std::time::Duration::from_secs(10);
/// A cost-12 hash of no password anyone has: an unknown email is checked against it, so it takes as long
/// as a known one and the answer's timing does not tell which emails have accounts.
const TIMING_PAD_HASH: &str = "$2b$12$f1FxdaQgXQJ//bxX69pIpuwkXZtUtt/DN/m7SCyghZb6lJRcCds5S";

/// A row of `users`.
#[derive(Debug, Clone)]
pub struct User {
    /// UUID.
    pub id: String,
    /// Lower-case email.
    pub email: String,
    /// bcrypt hash.
    pub password_hash: String,
    /// Email verified.
    pub is_verified: bool,
    /// Not disabled.
    pub is_active: bool,
    /// Sign in with Apple subject.
    pub apple_user_id: Option<String>,
    /// When it was made.
    pub created_at: Timestamp,
    /// Access tokens issued before this no longer count (set by a password reset or an account claim).
    pub sessions_valid_after: Option<Timestamp>,
}

impl User {
    const COLUMNS: &'static str = "id, email, password_hash, is_verified, is_active, apple_user_id, created_at, sessions_valid_after";

    fn from_row(row: &Row) -> Self {
        Self {
            id: row.get(0),
            email: row.get(1),
            password_hash: row.get(2),
            is_verified: row.get(3),
            is_active: row.get(4),
            apple_user_id: row.get(5),
            created_at: ts(row.get(6)),
            sessions_valid_after: row.get::<_, Option<std::time::SystemTime>>(7).map(ts),
        }
    }

    /// `UserOut`: `{id, email, is_verified, created_at}`.
    #[must_use]
    pub fn out(&self) -> serde_json::Value {
        serde_json::json!({
            "id": self.id,
            "email": self.email,
            "is_verified": self.is_verified,
            "created_at": iso_z(self.created_at),
        })
    }
}

/// A fresh access + refresh pair (`TokenPair`).
#[derive(Debug, Clone)]
pub struct IssuedTokens {
    /// The JWT.
    pub access_token: String,
    /// The opaque refresh token.
    pub refresh_token: String,
    /// Seconds until the access token expires.
    pub expires_in: i64,
}

impl IssuedTokens {
    /// `TokenPair` JSON.
    #[must_use]
    pub fn out(&self) -> serde_json::Value {
        serde_json::json!({
            "access_token": self.access_token,
            "refresh_token": self.refresh_token,
            "token_type": "bearer",
            "expires_in": self.expires_in,
        })
    }
}

/// What a sign-up mails.
#[derive(Debug)]
pub enum SignUpMail {
    /// A new address: the link that makes the account.
    Verify(EmailLink),
    /// The address already has an account: a reset link, so its owner can get in.
    Reset(EmailLink),
    /// A disabled account: no mail.
    Nothing,
}

/// A link to mail: the recipient and the raw token.
#[derive(Debug, Clone)]
pub struct EmailLink {
    /// Recipient.
    pub to: String,
    /// The unhashed token.
    pub token: String,
}

struct Session {
    id: String,
    user_id: String,
    expires_at: Timestamp,
    revoked_at: Option<Timestamp>,
    replaced_by_id: Option<String>,
    /// The sign-in it belongs to (rows from before families: its own id).
    family_id: String,
    /// When the credential was presented (rows from before: unknown, so never "recent").
    auth_time: Timestamp,
}

impl Session {
    const COLUMNS: &'static str =
        "id, user_id, expires_at, revoked_at, replaced_by_id, family_id, auth_time";

    fn from_row(row: &Row) -> Self {
        let id: String = row.get(0);
        Self {
            user_id: row.get(1),
            expires_at: ts(row.get(2)),
            revoked_at: row.get::<_, Option<std::time::SystemTime>>(3).map(ts),
            replaced_by_id: row.get(4),
            family_id: row
                .get::<_, Option<String>>(5)
                .unwrap_or_else(|| id.clone()),
            auth_time: row
                .get::<_, Option<std::time::SystemTime>>(6)
                .map_or(Timestamp::UNIX_EPOCH, ts),
            id,
        }
    }

    fn is_valid(&self, at: Timestamp) -> bool {
        self.revoked_at.is_none() && self.expires_at > at
    }
}

/// Whether a new account starts with its email verified.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Verified {
    Yes,
    No,
}

fn require_active(user: User) -> Result<User, AccountError> {
    if user.is_active {
        Ok(user)
    } else {
        Err(AccountError::AccountDisabled)
    }
}

/// `apple_account_email`: Apple's verified email claim, or a private address from the subject.
///
/// Never an email the client sends: `sign_in_with_apple` links an existing account by this address, so a
/// body-supplied one let anyone sign in to any account by naming its email.
#[must_use]
pub fn apple_account_email(verified_claim: Option<&str>, subject: &str) -> String {
    match verified_claim.map(str::trim) {
        Some(e) if !e.is_empty() => e.to_lowercase(),
        _ => format!("apple.{subject}@users.vedicpatro.com"),
    }
}

/// The 409 of a Facebook sign-in whose email has an account not linked to that Facebook user; the route
/// mails that address a set-password link, the way back in for accounts made before Facebook ids were stored.
pub const FACEBOOK_EMAIL_TAKEN: &str = "This email already has a Vedic Patro account. We have emailed it a link to set a password, or sign in with Google.";

impl Accounts {
    /// Deletes refresh and email tokens that ended long ago (they can never be used again). A sign-in's
    /// tokens go together, once all of them have ended: its signed-out mark is never dropped while a
    /// token of it could still be presented.
    pub async fn prune_expired(&self) {
        let run = async {
            let c = self.client().await?;
            c.execute(
                "DELETE FROM refresh_tokens r WHERE r.expires_at < now() - interval '30 days' AND NOT EXISTS (
                     SELECT 1 FROM refresh_tokens o WHERE o.family_id = r.family_id
                     AND o.expires_at >= now() - interval '30 days')",
                &[],
            )
            .await?;
            c.execute(
                "DELETE FROM email_tokens WHERE expires_at < now() - interval '7 days'",
                &[],
            )
            .await?;
            c.execute("DELETE FROM pending_signups WHERE expires_at < now()", &[])
                .await?;
            // Spent or lapsed join links, and open events past the year and a bit the dashboard reads.
            c.execute(
                "DELETE FROM family_invites WHERE expires_at < now() - interval '7 days' OR uses_left <= 0",
                &[],
            )
            .await?;
            c.execute(
                "DELETE FROM app_installation_events WHERE created_at < now() - interval '400 days'",
                &[],
            )
            .await?;
            Ok::<_, AccountError>(())
        };
        if let Err(e) = run.await {
            tracing::warn!(error = %e, "expired tokens not pruned");
        }
    }

    async fn by_email(&self, email: &str) -> Result<Option<User>, AccountError> {
        let c = self.client().await?;
        let row = c
            .query_opt(
                &format!("SELECT {} FROM users WHERE email = $1", User::COLUMNS),
                &[&email],
            )
            .await?;
        Ok(row.as_ref().map(User::from_row))
    }

    /// The account with this id.
    ///
    /// # Errors
    ///
    /// The database failed.
    pub async fn user(&self, id: &str) -> Result<Option<User>, AccountError> {
        let c = self.client().await?;
        let row = c
            .query_opt(
                &format!("SELECT {} FROM users WHERE id = $1", User::COLUMNS),
                &[&id],
            )
            .await?;
        Ok(row.as_ref().map(User::from_row))
    }

    async fn add_account(
        &self,
        email: &str,
        password_hash: &str,
        verified: Verified,
        apple_user_id: Option<&str>,
    ) -> Result<User, AccountError> {
        let is_verified = verified == Verified::Yes;
        let c = self.client().await?;
        let row = c
            .query_one(
                &format!(
                    "INSERT INTO users (id, email, password_hash, is_verified, is_active, apple_user_id) \
                     VALUES ($1, $2, $3, $4, true, $5) RETURNING {}",
                    User::COLUMNS
                ),
                &[&new_id(), &email, &password_hash, &is_verified, &apple_user_id],
            )
            .await
            .map_err(|e| {
                if crate::is_unique_violation(&e) {
                    AccountError::EmailAlreadyRegistered
                } else {
                    e.into()
                }
            })?;
        Ok(User::from_row(&row))
    }

    async fn set_verified(
        &self,
        id: &str,
        apple_user_id: Option<&str>,
    ) -> Result<(), AccountError> {
        let c = self.client().await?;
        match apple_user_id {
            Some(subject) => {
                c.execute(
                    "UPDATE users SET is_verified = true, apple_user_id = $2 WHERE id = $1",
                    &[&id, &subject],
                )
                .await?
            }
            None => {
                c.execute("UPDATE users SET is_verified = true WHERE id = $1", &[&id])
                    .await?
            }
        };
        Ok(())
    }

    /// A provider vouched for the email of an account nobody had verified: whoever signed it up with a password or a
    /// Facebook login may not own the address. Verify it for the provider's user and lock that stranger out: a new
    /// random password, the Facebook link dropped and every session ended.
    async fn claim_unverified(
        &self,
        id: &str,
        apple_user_id: Option<&str>,
    ) -> Result<(), AccountError> {
        let hash = hashed(&opaque_token()).await?;
        let at = sys(now());
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        tx.execute(
            "UPDATE users SET is_verified = true, password_hash = $2, apple_user_id = COALESCE($3, apple_user_id), facebook_user_id = NULL WHERE id = $1",
            &[&id, &hash, &apple_user_id],
        )
        .await?;
        let after = end_every_session(&tx, id, at).await?;
        tx.commit().await?;
        wait_past(after).await;
        Ok(())
    }

    /// An access JWT and a persisted refresh token, linked from the one it replaces. A rotation keeps
    /// the sign-in's family and the time its credential was presented; a new sign-in starts both.
    async fn start_session(
        &self,
        user: &User,
        rotated_from: Option<&Session>,
    ) -> Result<IssuedTokens, AccountError> {
        let raw = opaque_token();
        let at = now();
        let expires = at + SignedDuration::from_hours(24 * self.config.refresh_ttl_days);
        let id = new_id();
        let family = rotated_from.map_or_else(|| id.clone(), |s| s.family_id.clone());
        let auth_time = rotated_from.map_or(at, |s| s.auth_time);
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        tx.execute(
            "INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at, family_id, auth_time) \
             VALUES ($1, $2, $3, $4, $5, $6)",
            &[&id, &user.id, &hash_token(&raw), &sys(expires), &family, &sys(auth_time)],
        )
        .await?;
        if let Some(old) = rotated_from {
            tx.execute(
                "UPDATE refresh_tokens SET replaced_by_id = $2 WHERE id = $1",
                &[&old.id, &id],
            )
            .await?;
        }
        tx.commit().await?;
        Ok(IssuedTokens {
            access_token: create_access_token(
                &self.config.jwt_secret,
                &user.id,
                &user.email,
                at.as_second(),
                self.config.access_ttl_minutes,
                &family,
                auth_time.as_second(),
            ),
            refresh_token: raw,
            expires_in: self.config.access_ttl_minutes * 60,
        })
    }

    async fn new_link(
        &self,
        user: &User,
        kind: &str,
        ttl: SignedDuration,
    ) -> Result<EmailLink, AccountError> {
        let raw = opaque_token();
        let c = self.client().await?;
        // Only the newest link of a kind works: an older one, leaked or forwarded, can no longer act on the account.
        c.execute(
            "UPDATE email_tokens SET used_at = now() WHERE user_id = $1 AND kind = $2 AND used_at IS NULL",
            &[&user.id, &kind],
        )
        .await?;
        c.execute(
            "INSERT INTO email_tokens (id, user_id, kind, token_hash, expires_at) VALUES ($1, $2, $3, $4, $5)",
            &[&new_id(), &user.id, &kind, &hash_token(&raw), &sys(now() + ttl)],
        )
        .await?;
        Ok(EmailLink {
            to: user.email.clone(),
            token: raw,
        })
    }

    /// A sign-up: what to mail, and nothing that says whether the address already has an account.
    ///
    /// A new address gets a link that makes the account when opened (`verify_email`); an address with an active
    /// account gets a reset link instead; a disabled one gets nothing. The password is hashed either way, so the
    /// time taken does not tell them apart either.
    ///
    /// # Errors
    ///
    /// The database failed.
    pub async fn sign_up(&self, email: &str, password: &str) -> Result<SignUpMail, AccountError> {
        let email = email.to_lowercase();
        let hash = hashed(password).await?;
        match self.by_email(&email).await? {
            Some(user) if user.is_active => Ok(SignUpMail::Reset(
                self.new_link(&user, "reset", RESET_TTL).await?,
            )),
            Some(_) => Ok(SignUpMail::Nothing),
            None => {
                let raw = opaque_token();
                let c = self.client().await?;
                // Only the newest sign-up link of an address works.
                c.execute("DELETE FROM pending_signups WHERE email = $1", &[&email])
                    .await?;
                c.execute(
                    "INSERT INTO pending_signups (token_hash, email, password_hash, expires_at) VALUES ($1, $2, $3, $4)",
                    &[&hash_token(&raw), &email, &hash, &sys(now() + VERIFY_TTL)],
                )
                .await?;
                Ok(SignUpMail::Verify(EmailLink {
                    to: email,
                    token: raw,
                }))
            }
        }
    }

    /// Makes the account of a pending sign-up whose link this is, verified. `false`: not a sign-up link.
    async fn finish_sign_up(&self, raw: &str) -> Result<bool, AccountError> {
        let c = self.client().await?;
        let Some(row) = c
            .query_opt(
                "DELETE FROM pending_signups WHERE token_hash = $1 AND expires_at > now() RETURNING email, password_hash",
                &[&hash_token(raw)],
            )
            .await?
        else {
            return Ok(false);
        };
        let (email, hash): (String, String) = (row.get(0), row.get(1));
        match self.add_account(&email, &hash, Verified::Yes, None).await {
            // Taken since (a Google sign-in, say): the link is spent, the account already there.
            Ok(_) | Err(AccountError::EmailAlreadyRegistered) => Ok(true),
            Err(e) => Err(e),
        }
    }

    /// Email and password sign-in.
    ///
    /// # Errors
    ///
    /// Unknown email or wrong password (401), a disabled account (403).
    pub async fn sign_in(&self, email: &str, password: &str) -> Result<IssuedTokens, AccountError> {
        let user = self.by_email(&email.to_lowercase()).await?;
        let Some(user) = user else {
            verified(password, TIMING_PAD_HASH).await?;
            return Err(AccountError::InvalidCredentials);
        };
        if !verified(password, &user.password_hash).await? {
            return Err(AccountError::InvalidCredentials);
        }
        let user = require_active(user)?;
        self.start_session(&user, None).await
    }

    /// Google / Facebook: the provider vouched for the email.
    ///
    /// # Errors
    ///
    /// A disabled account, or the database failed.
    pub async fn sign_in_verified_email(&self, email: &str) -> Result<IssuedTokens, AccountError> {
        let email = email.to_lowercase();
        let user = match self.by_email(&email).await? {
            None => {
                self.add_account(&email, &hashed(&opaque_token()).await?, Verified::Yes, None)
                    .await?
            }
            Some(mut user) => {
                if !user.is_verified {
                    self.claim_unverified(&user.id, None).await?;
                    user.is_verified = true;
                }
                user
            }
        };
        let user = require_active(user)?;
        self.start_session(&user, None).await
    }

    /// Facebook: the Facebook user id is the identity. Facebook does not vouch for the email, so it
    /// never claims or links an account that already has it: that one is signed into with its own
    /// password or Google. A new email gets a new, unverified account linked to the Facebook id; verifying
    /// or resetting that address, or a Google/Apple sign-in claiming it, drops the link.
    ///
    /// # Errors
    ///
    /// The email belongs to another account (409), a disabled account, or the database failed.
    pub async fn sign_in_facebook(
        &self,
        facebook_id: &str,
        email: &str,
    ) -> Result<IssuedTokens, AccountError> {
        let email = email.to_lowercase();
        let c = self.client().await?;
        let linked = c
            .query_opt(
                &format!(
                    "SELECT {} FROM users WHERE facebook_user_id = $1",
                    User::COLUMNS
                ),
                &[&facebook_id],
            )
            .await?;
        drop(c);
        let user = if let Some(row) = linked {
            User::from_row(&row)
        } else if self.by_email(&email).await?.is_some() {
            return Err(AccountError::Conflict(FACEBOOK_EMAIL_TAKEN.to_owned()));
        } else {
            let user = self
                .add_account(&email, &hashed(&opaque_token()).await?, Verified::No, None)
                .await?;
            let c = self.client().await?;
            c.execute(
                "UPDATE users SET facebook_user_id = $2 WHERE id = $1",
                &[&user.id, &facebook_id],
            )
            .await?;
            user
        };
        let user = require_active(user)?;
        self.start_session(&user, None).await
    }

    /// Apple: the subject is the identity; the email links an existing account once.
    ///
    /// # Errors
    ///
    /// A disabled account, or the database failed.
    pub async fn sign_in_with_apple(
        &self,
        subject: &str,
        email: &str,
    ) -> Result<IssuedTokens, AccountError> {
        let c = self.client().await?;
        let by_subject = c
            .query_opt(
                &format!(
                    "SELECT {} FROM users WHERE apple_user_id = $1",
                    User::COLUMNS
                ),
                &[&subject],
            )
            .await?
            .as_ref()
            .map(User::from_row);
        drop(c);
        let user = match by_subject {
            None => match self.by_email(email).await? {
                None => {
                    self.add_account(
                        email,
                        &hashed(&opaque_token()).await?,
                        Verified::Yes,
                        Some(subject),
                    )
                    .await?
                }
                Some(mut user) => {
                    if user.is_verified {
                        self.set_verified(&user.id, Some(subject)).await?;
                    } else {
                        self.claim_unverified(&user.id, Some(subject)).await?;
                    }
                    user.is_verified = true;
                    user.apple_user_id = Some(subject.to_owned());
                    user
                }
            },
            Some(mut user) => {
                if !user.is_verified {
                    // A row linked before the verified-email rule may hold a password someone else set:
                    // the Apple ID's first verified sign-in locks that password and its sessions out.
                    self.claim_unverified(&user.id, None).await?;
                    user.is_verified = true;
                }
                user
            }
        };
        let user = require_active(user)?;
        self.start_session(&user, None).await
    }

    async fn session_where(
        &self,
        column: &str,
        value: &str,
    ) -> Result<Option<Session>, AccountError> {
        let c = self.client().await?;
        let row = c
            .query_opt(
                &format!(
                    "SELECT {} FROM refresh_tokens WHERE {column} = $1",
                    Session::COLUMNS
                ),
                &[&value],
            )
            .await?;
        Ok(row.as_ref().map(Session::from_row))
    }

    /// Revokes a live refresh token that never had a successor; false when another request spent it first.
    async fn spend(&self, session_id: &str) -> Result<bool, AccountError> {
        let c = self.client().await?;
        let spent = c
            .execute(
                "UPDATE refresh_tokens SET revoked_at = $2 WHERE id = $1 AND revoked_at IS NULL AND replaced_by_id IS NULL",
                &[&session_id, &sys(now())],
            )
            .await?;
        Ok(spent == 1)
    }

    /// Rotates a refresh token: the used one is revoked and a new pair issued.
    ///
    /// A client that lost the reply to a rotation may present the old token
    /// again within [`LOST_REPLY_GRACE`] while its successor was never used;
    /// that successor is retired. Spending is conditional, so of two requests
    /// racing on one token only one gets a session, and a replaced token
    /// replayed later gets none.
    ///
    /// # Errors
    ///
    /// An unknown, revoked or expired token, or a gone/disabled account (401).
    pub async fn refresh_session(&self, raw: &str) -> Result<IssuedTokens, AccountError> {
        let Some(stored) = self.session_where("token_hash", &hash_token(raw)).await? else {
            return Err(invalid_session());
        };
        let at = now();
        let spent = if stored.is_valid(at) {
            self.spend(&stored.id).await?
        } else {
            let lost_reply = stored.expires_at > at
                && stored
                    .revoked_at
                    .is_some_and(|r| r + LOST_REPLY_GRACE >= at);
            match (&stored.replaced_by_id, lost_reply) {
                (Some(next), true) => match self.session_where("id", next).await? {
                    Some(next) if next.is_valid(at) => self.spend(&next.id).await?,
                    _ => false,
                },
                _ => false,
            }
        };
        if !spent {
            return Err(invalid_session());
        }
        let user = self.user(&stored.user_id).await?;
        let Some(user) = user.filter(|u| u.is_active) else {
            return Err(AccountError::InvalidSession("User not found".to_owned()));
        };
        self.start_session(&user, Some(&stored)).await
    }

    /// Ends the sign-in a refresh token belongs to: every refresh token of that sign-in is revoked
    /// (a successor from a lost reply too) and every access token of it stops working at once. An
    /// unknown token is not an error.
    ///
    /// # Errors
    ///
    /// The database failed.
    pub async fn sign_out(&self, raw: &str) -> Result<(), AccountError> {
        let c = self.client().await?;
        c.execute(
            "UPDATE refresh_tokens SET revoked_at = COALESCE(revoked_at, $2), signed_out_at = $2 \
             WHERE signed_out_at IS NULL AND (token_hash = $1 OR family_id = (SELECT family_id FROM refresh_tokens WHERE token_hash = $1))",
            &[&hash_token(raw), &sys(now())],
        )
        .await?;
        Ok(())
    }

    /// Deletes the account and everything that belongs to it.
    ///
    /// # Errors
    ///
    /// The database failed.
    pub async fn delete_account(&self, user: &User) -> Result<(), AccountError> {
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        crate::family::store::leave_all(&tx, &user.id).await?;
        tx.execute("DELETE FROM users WHERE id = $1", &[&user.id])
            .await?;
        tx.commit().await?;
        self.sweep_media().await;
        Ok(())
    }

    /// A usable email link of `kind` and its account.
    async fn redeem(&self, raw: &str, kind: &str) -> Result<(String, User), AccountError> {
        let c = self.client().await?;
        let row = c
            .query_opt(
                "SELECT id, user_id, expires_at, used_at FROM email_tokens WHERE token_hash = $1 AND kind = $2",
                &[&hash_token(raw), &kind],
            )
            .await?;
        drop(c);
        let Some(row) = row else {
            return Err(invalid_link());
        };
        let used: Option<std::time::SystemTime> = row.get(3);
        if used.is_some() || ts(row.get(2)) <= now() {
            return Err(invalid_link());
        }
        let owner: String = row.get(1);
        let Some(account) = self.user(&owner).await? else {
            return Err(AccountError::InvalidLink("User not found".to_owned()));
        };
        Ok((row.get(0), account))
    }

    /// Marks the email verified. Proving the address outranks a Facebook link made before it was proven
    /// (anyone can type someone else's email into a Facebook sign-up), so that link is dropped and every
    /// session ends, as on a claim or a reset: a stranger's Facebook sign-in must not outlive the proof.
    ///
    /// # Errors
    ///
    /// An unknown, used or expired link (400).
    pub async fn verify_email(&self, raw: &str) -> Result<(), AccountError> {
        if self.finish_sign_up(raw).await? {
            return Ok(());
        }
        let (link_id, user) = self.redeem(raw, "verify").await?;
        let at = sys(now());
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        tx.execute(
            "UPDATE users SET is_verified = true, facebook_user_id = NULL WHERE id = $1",
            &[&user.id],
        )
        .await?;
        use_link(&tx, &link_id, &user.id, "verify").await?;
        let after = end_every_session(&tx, &user.id, at).await?;
        tx.commit().await?;
        wait_past(after).await;
        Ok(())
    }

    /// A fresh verification link, or `None` when already verified.
    ///
    /// # Errors
    ///
    /// The database failed.
    pub async fn resend_verification(
        &self,
        user: &User,
    ) -> Result<Option<EmailLink>, AccountError> {
        if user.is_verified {
            return Ok(None);
        }
        self.new_link(user, "verify", VERIFY_TTL).await.map(Some)
    }

    /// A reset link for an active account, `None` otherwise.
    ///
    /// # Errors
    ///
    /// The database failed.
    pub async fn request_password_reset(
        &self,
        email: &str,
    ) -> Result<Option<EmailLink>, AccountError> {
        match self.by_email(&email.to_lowercase()).await? {
            Some(user) if user.is_active => {
                self.new_link(&user, "reset", RESET_TTL).await.map(Some)
            }
            _ => Ok(None),
        }
    }

    /// Sets the new password, drops any Facebook link and ends every session: the reset proves the address.
    ///
    /// # Errors
    ///
    /// An unknown, used or expired link (400).
    pub async fn reset_password(&self, raw: &str, password: &str) -> Result<(), AccountError> {
        let (link_id, user) = self.redeem(raw, "reset").await?;
        let hash = hashed(password).await?;
        let at = sys(now());
        let mut c = self.client().await?;
        let tx = c.transaction().await?;
        tx.execute(
            "UPDATE users SET password_hash = $2, facebook_user_id = NULL WHERE id = $1",
            &[&user.id, &hash],
        )
        .await?;
        use_link(&tx, &link_id, &user.id, "reset").await?;
        let after = end_every_session(&tx, &user.id, at).await?;
        tx.commit().await?;
        wait_past(after).await;
        Ok(())
    }

    /// The signed-in user for a bearer token, as `get_current_user` decides.
    ///
    /// # Errors
    ///
    /// `Err(None)`: an invalid token (401 `Invalid or expired token`);
    /// `Err(Some(..))`: no such active user (401 `User not found`) or a database failure.
    pub async fn current_user(&self, token: &str) -> Result<User, Option<AccountError>> {
        self.current_session(token).await.map(|(user, _)| user)
    }

    /// [`Self::current_user`] and what the token says (its sign-in and when the credential was presented).
    ///
    /// # Errors
    ///
    /// As [`Self::current_user`]; a token of a signed-out sign-in is invalid.
    pub async fn current_session(
        &self,
        token: &str,
    ) -> Result<(User, crate::credentials::AccessToken), Option<AccountError>> {
        let claims = crate::credentials::access_claims(
            &self.config.jwt_secret,
            token,
            Timestamp::now().as_second(),
        )
        .ok_or(None)?;
        if let Some(sid) = &claims.sid {
            match self.signed_out(sid).await {
                Ok(false) => {}
                Ok(true) => return Err(None),
                Err(e) => return Err(Some(e)),
            }
        }
        let current = |user: &User| {
            user.sessions_valid_after
                .is_none_or(|after| claims.iat.is_some_and(|iat| iat >= after.as_second()))
        };
        match self.user(&claims.sub).await {
            Ok(Some(user)) if user.is_active && current(&user) => Ok((user, claims)),
            Ok(_) => Err(Some(AccountError::InvalidSession(
                "User not found".to_owned(),
            ))),
            Err(e) => Err(Some(e)),
        }
    }

    /// Whether the sign-in `family` was ended by signing out.
    async fn signed_out(&self, family: &str) -> Result<bool, AccountError> {
        let c = self.client().await?;
        let row = c
            .query_opt(
                "SELECT 1 FROM refresh_tokens WHERE family_id = $1 AND signed_out_at IS NOT NULL LIMIT 1",
                &[&family],
            )
            .await?;
        Ok(row.is_some())
    }

    /// The user id of a valid access token (no database read).
    #[must_use]
    pub fn token_subject(&self, token: &str) -> Option<String> {
        crate::credentials::access_subject(
            &self.config.jwt_secret,
            token,
            Timestamp::now().as_second(),
        )
    }
}

/// Spends an email link inside the transaction that acts on it: a second use racing this one finds it spent and the
/// whole transaction fails. Every other open link of the kind ends with it.
/// Ends every session of `user` (claim, verified email, password reset): every refresh token is revoked,
/// the calendar feed's secret URL stops working (a new one is made when asked for), and access tokens
/// stop counting. Access tokens carry whole seconds (`iat`), so the cut-off is the next whole second:
/// a token from the same second as this call is dead too. Returns that cut-off for [`wait_past`].
async fn end_every_session(
    tx: &tokio_postgres::Transaction<'_>,
    user: &str,
    at: std::time::SystemTime,
) -> Result<std::time::SystemTime, AccountError> {
    let row = tx
        .query_one(
            "UPDATE users SET sessions_valid_after = date_trunc('second', now()) + interval '1 second' WHERE id = $1 RETURNING sessions_valid_after",
            &[&user],
        )
        .await?;
    tx.execute(
        "UPDATE refresh_tokens SET revoked_at = $2 WHERE user_id = $1 AND revoked_at IS NULL",
        &[&user, &at],
    )
    .await?;
    tx.execute("DELETE FROM calendar_feeds WHERE user_id = $1", &[&user])
        .await?;
    Ok(row.get(0))
}

/// Waits until the cut-off has passed, so a session started right after (a provider sign-in that just
/// claimed the account) is issued after it and counts. At most a second.
async fn wait_past(after: std::time::SystemTime) {
    if let Ok(left) = after.duration_since(std::time::SystemTime::now()) {
        tokio::time::sleep(
            left.min(std::time::Duration::from_secs(1)) + std::time::Duration::from_millis(5),
        )
        .await;
    }
}

async fn use_link(
    tx: &tokio_postgres::Transaction<'_>,
    link_id: &str,
    user_id: &str,
    kind: &str,
) -> Result<(), AccountError> {
    let at = sys(now());
    let spent = tx
        .execute(
            "UPDATE email_tokens SET used_at = $2 WHERE id = $1 AND used_at IS NULL",
            &[&link_id, &at],
        )
        .await?;
    if spent != 1 {
        return Err(invalid_link());
    }
    tx.execute(
        "UPDATE email_tokens SET used_at = $2 WHERE user_id = $1 AND kind = $3 AND used_at IS NULL",
        &[&user_id, &at, &kind],
    )
    .await?;
    Ok(())
}

fn invalid_session() -> AccountError {
    AccountError::InvalidSession("Invalid or expired refresh token".to_owned())
}

fn invalid_link() -> AccountError {
    AccountError::InvalidLink("Invalid or expired link".to_owned())
}

/// bcrypt (cost 12, about a quarter second of CPU) on the blocking pool: on an async worker it
/// would stall every other request on that worker, and the production box has two.
///
/// The [`BCRYPT`] turn moves into the task, so a dropped request frees it only when the hash is done.
async fn hashed(password: &str) -> Result<String, AccountError> {
    let password = password.to_owned();
    let turn = bcrypt_turn().await?;
    Ok(tokio::task::spawn_blocking(move || {
        let _turn = turn;
        hash_password(&password)
    })
    .await
    .unwrap_or_else(|e| std::panic::resume_unwind(e.into_panic())))
}

/// A turn at bcrypt within [`BCRYPT_WAIT`], else 429.
async fn bcrypt_turn() -> Result<tokio::sync::SemaphorePermit<'static>, AccountError> {
    match tokio::time::timeout(BCRYPT_WAIT, BCRYPT.acquire()).await {
        Ok(Ok(turn)) => Ok(turn),
        _ => Err(AccountError::TooManyRequests),
    }
}

/// [`verify_password`] on the blocking pool, one at a time, for the same reasons as [`hashed`].
async fn verified(password: &str, hash: &str) -> Result<bool, AccountError> {
    let (password, hash) = (password.to_owned(), hash.to_owned());
    let turn = bcrypt_turn().await?;
    Ok(tokio::task::spawn_blocking(move || {
        let _turn = turn;
        verify_password(&password, &hash)
    })
    .await
    .unwrap_or_else(|e| std::panic::resume_unwind(e.into_panic())))
}

#[cfg(test)]
mod timing_pad {
    #[test]
    fn the_pad_is_a_real_cost_12_hash() {
        // A malformed pad would be refused at once, and the timing would tell unknown emails apart again.
        assert!(bcrypt::verify("never-a-password", super::TIMING_PAD_HASH).expect("well formed"));
        assert!(super::TIMING_PAD_HASH.starts_with("$2b$12$"));
    }
}
