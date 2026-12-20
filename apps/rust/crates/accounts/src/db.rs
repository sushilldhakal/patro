//! The Postgres pool and schema (`database/db.py` and `database/models.py`).
//!
//! The tables, columns, indexes and constraints are the ones `SQLAlchemy`'s
//! `create_all` makes, so the Rust server and the Python app can share one
//! database. Python's `_ensure_*` column patches become `ADD COLUMN IF NOT EXISTS`.

use std::{
    str::FromStr,
    time::{Duration, SystemTime},
};

use deadpool_postgres::{Manager, ManagerConfig, Pool, RecyclingMethod, Runtime};
use jiff::Timestamp;
use tokio_postgres::NoTls;

use crate::AccountError;

/// Builds the pool for `url` (no connection is made yet).
///
/// # Errors
///
/// The URL does not parse.
pub fn pool(url: &str, size: usize) -> Result<Pool, AccountError> {
    let mut config = tokio_postgres::Config::from_str(url)
        .map_err(|e| AccountError::Database(format!("bad database URL: {e}")))?;
    // A runaway query (an admin scan) is stopped by Postgres instead of holding a connection
    // the sign-in routes need; a dropped request does not cancel its query otherwise.
    if config.get_options().is_none() {
        config.options("-c statement_timeout=20000");
    }
    let manager = Manager::from_config(
        config,
        NoTls,
        ManagerConfig {
            recycling_method: RecyclingMethod::Fast,
        },
    );
    // Waiting for a connection is bounded too: a full pool answers an error, not a hang.
    Pool::builder(manager)
        .max_size(size)
        .runtime(Runtime::Tokio1)
        .wait_timeout(Some(Duration::from_secs(10)))
        .create_timeout(Some(Duration::from_secs(10)))
        .recycle_timeout(Some(Duration::from_secs(5)))
        .build()
        .map_err(|e| AccountError::Database(e.to_string()))
}

const SCHEMA: &str = r"
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    email VARCHAR(320) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_verified BOOLEAN NOT NULL,
    is_active BOOLEAN NOT NULL,
    apple_user_id VARCHAR(128),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email ON users (email);
ALTER TABLE users ADD COLUMN IF NOT EXISTS apple_user_id VARCHAR(128);
ALTER TABLE users ADD COLUMN IF NOT EXISTS sessions_valid_after TIMESTAMP WITH TIME ZONE;
CREATE UNIQUE INDEX IF NOT EXISTS ix_users_apple_user_id ON users (apple_user_id);

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked_at TIMESTAMP WITH TIME ZONE,
    replaced_by_id VARCHAR(36),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_refresh_tokens_user_id ON refresh_tokens (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS ix_refresh_tokens_token_hash ON refresh_tokens (token_hash);
ALTER TABLE refresh_tokens ADD COLUMN IF NOT EXISTS replaced_by_id VARCHAR(36);
-- One sign-in = one family across rotations; access tokens carry it, and signing out ends it.
ALTER TABLE refresh_tokens ADD COLUMN IF NOT EXISTS family_id VARCHAR(36);
ALTER TABLE refresh_tokens ADD COLUMN IF NOT EXISTS auth_time TIMESTAMP WITH TIME ZONE;
ALTER TABLE refresh_tokens ADD COLUMN IF NOT EXISTS signed_out_at TIMESTAMP WITH TIME ZONE;
CREATE INDEX IF NOT EXISTS ix_refresh_tokens_family_id ON refresh_tokens (family_id);
ALTER TABLE users ADD COLUMN IF NOT EXISTS facebook_user_id VARCHAR(64);
CREATE UNIQUE INDEX IF NOT EXISTS ix_users_facebook_user_id ON users (facebook_user_id);

CREATE TABLE IF NOT EXISTS email_tokens (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    kind VARCHAR(20) NOT NULL,
    token_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_email_tokens_user_id ON email_tokens (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS ix_email_tokens_token_hash ON email_tokens (token_hash);
CREATE INDEX IF NOT EXISTS ix_email_tokens_user_kind ON email_tokens (user_id, kind);

-- A sign-up waiting for its email link: the account is made only when the link is opened, so signing up never
-- says whether an address already has an account.
CREATE TABLE IF NOT EXISTS pending_signups (
    token_hash VARCHAR(64) NOT NULL PRIMARY KEY,
    email VARCHAR(320) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_pending_signups_email ON pending_signups (email);

CREATE TABLE IF NOT EXISTS profiles (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    full_name VARCHAR(120) NOT NULL,
    phone VARCHAR(32),
    email VARCHAR(320),
    gender VARCHAR(16),
    country VARCHAR(80),
    city VARCHAR(120),
    location_label VARCHAR(200),
    latitude FLOAT,
    longitude FLOAT,
    timezone VARCHAR(64),
    birth_date VARCHAR(32),
    birth_time VARCHAR(16),
    birth_era VARCHAR(4),
    notes TEXT,
    is_default BOOLEAN NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_profiles_user_id ON profiles (user_id);

CREATE TABLE IF NOT EXISTS devices (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    push_token VARCHAR(255) NOT NULL,
    platform VARCHAR(16) NOT NULL,
    timezone VARCHAR(64),
    locale VARCHAR(16),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    CONSTRAINT uq_devices_push_token UNIQUE (push_token)
);
CREATE INDEX IF NOT EXISTS ix_devices_user_id ON devices (user_id);

CREATE TABLE IF NOT EXISTS reminders (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    profile_id VARCHAR(36) REFERENCES profiles (id) ON DELETE CASCADE,
    window_kind VARCHAR(8) NOT NULL,
    window_key VARCHAR(48) NOT NULL,
    lead_minutes INTEGER NOT NULL,
    weekdays VARCHAR(20) NOT NULL,
    label VARCHAR(120),
    enabled BOOLEAN NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_reminders_user_id ON reminders (user_id);

CREATE TABLE IF NOT EXISTS user_watchlists (
    user_id VARCHAR(36) NOT NULL PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    items TEXT NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS user_sky_favourites (
    user_id VARCHAR(36) NOT NULL PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    ids TEXT NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS user_playlists (
    user_id VARCHAR(36) NOT NULL PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    data TEXT NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS user_places (
    user_id VARCHAR(36) NOT NULL PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    data TEXT NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS calendar_feeds (
    user_id VARCHAR(36) NOT NULL PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    token VARCHAR(64) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    synced_at TIMESTAMP WITH TIME ZONE,
    synced_app VARCHAR(8)
);
CREATE UNIQUE INDEX IF NOT EXISTS ix_calendar_feeds_token ON calendar_feeds (token);
ALTER TABLE calendar_feeds ADD COLUMN IF NOT EXISTS synced_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE calendar_feeds ADD COLUMN IF NOT EXISTS synced_app VARCHAR(8);

CREATE TABLE IF NOT EXISTS calendar_events (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    profile_id VARCHAR(36) REFERENCES profiles (id) ON DELETE SET NULL,
    title VARCHAR(200) NOT NULL,
    location VARCHAR(200),
    notes TEXT,
    all_day BOOLEAN NOT NULL,
    starts_at TIMESTAMP WITH TIME ZONE NOT NULL,
    ends_at TIMESTAMP WITH TIME ZONE NOT NULL,
    timezone VARCHAR(64) NOT NULL,
    kind VARCHAR(16) DEFAULT 'event' NOT NULL,
    priority INTEGER DEFAULT '0' NOT NULL,
    repeat VARCHAR(16) NOT NULL,
    alerts VARCHAR(40) NOT NULL,
    source_kind VARCHAR(16),
    source_key VARCHAR(64),
    invitees TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_calendar_events_user_id ON calendar_events (user_id);
CREATE INDEX IF NOT EXISTS ix_calendar_events_starts_at ON calendar_events (starts_at);
ALTER TABLE calendar_events ADD COLUMN IF NOT EXISTS kind VARCHAR(16) NOT NULL DEFAULT 'event';
ALTER TABLE calendar_events ADD COLUMN IF NOT EXISTS priority INTEGER NOT NULL DEFAULT 0;
ALTER TABLE calendar_events ALTER COLUMN kind TYPE VARCHAR(16);

CREATE TABLE IF NOT EXISTS app_installations (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    installation_id VARCHAR(36) NOT NULL,
    platform VARCHAR(16) NOT NULL,
    app_version VARCHAR(32),
    os_version VARCHAR(32),
    country_code VARCHAR(2),
    user_id VARCHAR(36) REFERENCES users (id) ON DELETE SET NULL,
    is_active BOOLEAN NOT NULL,
    first_seen_at TIMESTAMP WITH TIME ZONE NOT NULL,
    last_seen_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ix_app_installations_installation_id ON app_installations (installation_id);
CREATE INDEX IF NOT EXISTS ix_app_installations_user_id ON app_installations (user_id);
CREATE INDEX IF NOT EXISTS ix_app_installations_first_seen_at ON app_installations (first_seen_at);
CREATE INDEX IF NOT EXISTS ix_app_installations_last_seen_at ON app_installations (last_seen_at);

CREATE TABLE IF NOT EXISTS app_installation_events (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    installation_id VARCHAR(36) NOT NULL,
    event_type VARCHAR(24) NOT NULL,
    app_version VARCHAR(32),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_app_installation_events_installation_id ON app_installation_events (installation_id);
CREATE INDEX IF NOT EXISTS ix_app_installation_events_created ON app_installation_events (created_at);

CREATE TABLE IF NOT EXISTS app_daily_sessions (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    day VARCHAR(10) NOT NULL,
    platform VARCHAR(16) NOT NULL,
    sessions INTEGER NOT NULL,
    CONSTRAINT uq_app_daily_sessions_day_platform UNIQUE (day, platform)
);

ALTER TABLE app_installations ADD COLUMN IF NOT EXISTS device_model VARCHAR(64);
ALTER TABLE app_installations ADD COLUMN IF NOT EXISTS city VARCHAR(64);
ALTER TABLE app_installations ADD COLUMN IF NOT EXISTS timezone VARCHAR(64);

CREATE TABLE IF NOT EXISTS app_screen_usage (
    day VARCHAR(10) NOT NULL,
    hour SMALLINT NOT NULL,
    installation_id VARCHAR(36) NOT NULL,
    screen VARCHAR(64) NOT NULL,
    views INTEGER NOT NULL,
    seconds INTEGER NOT NULL,
    PRIMARY KEY (day, hour, installation_id, screen)
);

-- Banshabali (family trees). Nothing here is deleted with the account that wrote it: a person's
-- facts and the history of a tree belong to the family (see family::store::leave_all).
CREATE TABLE IF NOT EXISTS family_trees (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    thar VARCHAR(80) DEFAULT '' NOT NULL,
    gotra VARCHAR(80) DEFAULT '' NOT NULL,
    kuldevata VARCHAR(120) DEFAULT '' NOT NULL,
    multhalo VARCHAR(200) DEFAULT '' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS family_members (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    tree_id VARCHAR(36) NOT NULL REFERENCES family_trees (id) ON DELETE CASCADE,
    user_id VARCHAR(36) NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role VARCHAR(16) NOT NULL,
    name VARCHAR(120) NOT NULL,
    person_id VARCHAR(36),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    CONSTRAINT uq_family_members_tree_user UNIQUE (tree_id, user_id)
);
CREATE INDEX IF NOT EXISTS ix_family_members_user_id ON family_members (user_id);
-- A person's identity holds no facts, so trees that share an ancestor can point at one identity.
CREATE TABLE IF NOT EXISTS family_identities (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    same_as VARCHAR(36),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS family_people (
    tree_id VARCHAR(36) NOT NULL REFERENCES family_trees (id) ON DELETE CASCADE,
    person_id VARCHAR(36) NOT NULL REFERENCES family_identities (id),
    father_id VARCHAR(36),
    mother_id VARCHAR(36),
    sib_order INTEGER NOT NULL,
    facts TEXT NOT NULL,
    version INTEGER NOT NULL,
    PRIMARY KEY (tree_id, person_id)
);
CREATE TABLE IF NOT EXISTS family_unions (
    tree_id VARCHAR(36) NOT NULL REFERENCES family_trees (id) ON DELETE CASCADE,
    a_id VARCHAR(36) NOT NULL,
    b_id VARCHAR(36) NOT NULL,
    position INTEGER NOT NULL,
    PRIMARY KEY (tree_id, a_id, b_id)
);
CREATE TABLE IF NOT EXISTS family_changes (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    tree_id VARCHAR(36) NOT NULL REFERENCES family_trees (id) ON DELETE CASCADE,
    user_id VARCHAR(36) REFERENCES users (id) ON DELETE SET NULL,
    user_name VARCHAR(120) NOT NULL,
    op TEXT NOT NULL,
    title VARCHAR(120) NOT NULL,
    note VARCHAR(1000) NOT NULL,
    base_version INTEGER,
    status VARCHAR(12) NOT NULL,
    delta TEXT,
    reviewer_name VARCHAR(120),
    reason VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    decided_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX IF NOT EXISTS ix_family_changes_tree_status ON family_changes (tree_id, status, created_at);
CREATE INDEX IF NOT EXISTS ix_family_changes_user_id ON family_changes (user_id);
CREATE TABLE IF NOT EXISTS family_invites (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    tree_id VARCHAR(36) NOT NULL REFERENCES family_trees (id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL,
    role VARCHAR(16) NOT NULL,
    person_id VARCHAR(36),
    inviter_name VARCHAR(120) NOT NULL,
    uses_left INTEGER NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ix_family_invites_token_hash ON family_invites (token_hash);
CREATE INDEX IF NOT EXISTS ix_family_invites_tree_id ON family_invites (tree_id);
ALTER TABLE family_trees ADD COLUMN IF NOT EXISTS visibility VARCHAR(12) NOT NULL DEFAULT 'private';
ALTER TABLE family_trees ADD COLUMN IF NOT EXISTS discoverable BOOLEAN NOT NULL DEFAULT FALSE;
-- The public tree search matches anywhere in these words: a trigram index answers it without reading every tree.
-- `||` (not concat_ws, which is not immutable) so it can be indexed; the columns are NOT NULL, so it is the same text.
-- Where pg_trgm cannot be installed the search still works, unindexed.
DO $$ BEGIN CREATE EXTENSION IF NOT EXISTS pg_trgm; EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'pg_trgm unavailable'; END $$;
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') THEN
        CREATE INDEX IF NOT EXISTS ix_family_trees_public_search ON family_trees
            USING gin ((name || ' ' || thar || ' ' || gotra || ' ' || multhalo) gin_trgm_ops) WHERE visibility = 'public';
    END IF;
END $$;
ALTER TABLE family_members ADD COLUMN IF NOT EXISTS notices BOOLEAN NOT NULL DEFAULT TRUE;
-- Who made each link and which link each member came in by: taking a member out cancels both.
ALTER TABLE family_invites ADD COLUMN IF NOT EXISTS created_by VARCHAR(36);
ALTER TABLE family_members ADD COLUMN IF NOT EXISTS invite_id VARCHAR(36);
CREATE TABLE IF NOT EXISTS family_media (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    tree_id VARCHAR(36) NOT NULL REFERENCES family_trees (id) ON DELETE CASCADE,
    person_id VARCHAR(36),
    user_id VARCHAR(36) REFERENCES users (id) ON DELETE SET NULL,
    user_name VARCHAR(120) NOT NULL,
    kind VARCHAR(12) NOT NULL,
    title VARCHAR(200) NOT NULL,
    object_key VARCHAR(200) NOT NULL,
    content_type VARCHAR(40) NOT NULL,
    bytes INTEGER NOT NULL,
    status VARCHAR(12) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_family_media_tree_id ON family_media (tree_id, person_id);
CREATE INDEX IF NOT EXISTS ix_family_media_user_id ON family_media (user_id);
-- Files whose rows are gone and whose objects are still to be deleted.
CREATE TABLE IF NOT EXISTS family_media_gone (object_key VARCHAR(200) NOT NULL PRIMARY KEY);
CREATE OR REPLACE FUNCTION family_media_forget() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN INSERT INTO family_media_gone (object_key) VALUES (OLD.object_key) ON CONFLICT DO NOTHING; RETURN OLD; END $$;
CREATE OR REPLACE TRIGGER family_media_deleted AFTER DELETE ON family_media FOR EACH ROW EXECUTE FUNCTION family_media_forget();
CREATE TABLE IF NOT EXISTS family_sources (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    tree_id VARCHAR(36) NOT NULL REFERENCES family_trees (id) ON DELETE CASCADE,
    user_id VARCHAR(36) REFERENCES users (id) ON DELETE SET NULL,
    user_name VARCHAR(120) NOT NULL,
    kind VARCHAR(16) NOT NULL,
    title VARCHAR(200) NOT NULL,
    reference VARCHAR(300) NOT NULL,
    note VARCHAR(2000) NOT NULL,
    media_id VARCHAR(36) REFERENCES family_media (id) ON DELETE SET NULL,
    status VARCHAR(12) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_family_sources_tree_id ON family_sources (tree_id);
CREATE TABLE IF NOT EXISTS family_source_links (
    source_id VARCHAR(36) NOT NULL REFERENCES family_sources (id) ON DELETE CASCADE,
    person_id VARCHAR(36) NOT NULL,
    field VARCHAR(12) NOT NULL,
    PRIMARY KEY (source_id, person_id, field)
);
CREATE TABLE IF NOT EXISTS family_claims (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    tree_id VARCHAR(36) NOT NULL REFERENCES family_trees (id) ON DELETE CASCADE,
    person_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    note VARCHAR(500) NOT NULL,
    status VARCHAR(12) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_family_claims_tree_id ON family_claims (tree_id, status);
CREATE TABLE IF NOT EXISTS family_private (
    tree_id VARCHAR(36) NOT NULL REFERENCES family_trees (id) ON DELETE CASCADE,
    person_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    details TEXT NOT NULL,
    shared BOOLEAN NOT NULL,
    PRIMARY KEY (tree_id, person_id)
);
CREATE TABLE IF NOT EXISTS family_reports (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    tree_id VARCHAR(36) NOT NULL REFERENCES family_trees (id) ON DELETE CASCADE,
    user_id VARCHAR(36) REFERENCES users (id) ON DELETE SET NULL,
    reason VARCHAR(1000) NOT NULL,
    status VARCHAR(12) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_family_reports_status ON family_reports (status);
CREATE TABLE IF NOT EXISTS family_blocks (
    tree_id VARCHAR(36) NOT NULL REFERENCES family_trees (id) ON DELETE CASCADE,
    user_id VARCHAR(36) NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    user_name VARCHAR(120) NOT NULL,
    PRIMARY KEY (tree_id, user_id)
);
-- Two trees their families joined. Nothing is merged: a pair says two people are the same one, and
-- can be ended.
CREATE TABLE IF NOT EXISTS family_links (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    tree_a VARCHAR(36) NOT NULL REFERENCES family_trees (id) ON DELETE CASCADE,
    tree_b VARCHAR(36) NOT NULL REFERENCES family_trees (id) ON DELETE CASCADE,
    status VARCHAR(12) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_family_links_a ON family_links (tree_a);
CREATE INDEX IF NOT EXISTS ix_family_links_b ON family_links (tree_b);
CREATE UNIQUE INDEX IF NOT EXISTS ix_family_links_open ON family_links (LEAST(tree_a, tree_b), GREATEST(tree_a, tree_b)) WHERE status <> 'ended';
CREATE TABLE IF NOT EXISTS family_pairs (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    link_id VARCHAR(36) NOT NULL REFERENCES family_links (id) ON DELETE CASCADE,
    person_a VARCHAR(36) NOT NULL,
    person_b VARCHAR(36) NOT NULL,
    by_a VARCHAR(120),
    by_b VARCHAR(120),
    status VARCHAR(12) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_family_pairs_link_id ON family_pairs (link_id);
-- Accounts verified before Facebook stopped vouching for emails may carry a Facebook link made on the
-- strength of that email alone: end their sessions and drop the link. No account can reach this state
-- since (Facebook makes unverified accounts; verifying drops the link), so on later starts it matches nothing.
UPDATE refresh_tokens SET revoked_at = now() WHERE revoked_at IS NULL
    AND user_id IN (SELECT id FROM users WHERE is_verified AND facebook_user_id IS NOT NULL);
UPDATE users SET facebook_user_id = NULL, sessions_valid_after = now()
    WHERE is_verified AND facebook_user_id IS NOT NULL;
";

/// Creates the tables if they are missing; safe on every start.
///
/// # Errors
///
/// The database is unreachable or refuses the DDL.
pub async fn init(pool: &Pool) -> Result<(), AccountError> {
    let client = pool.get().await?;
    // One server-wide lock so two workers starting together do not race the DDL.
    client
        .batch_execute(&format!(
            "SELECT pg_advisory_lock(727274); {SCHEMA} SELECT pg_advisory_unlock(727274);"
        ))
        .await?;
    Ok(())
}

/// A random version-4 UUID string (the `_uuid` default of the Python models).
#[must_use]
pub fn new_id() -> String {
    uuid::Uuid::new_v4().to_string()
}

/// A Postgres `timestamptz` value as a [`Timestamp`] (microsecond precision).
#[must_use]
pub fn ts(value: SystemTime) -> Timestamp {
    Timestamp::try_from(value).unwrap_or(Timestamp::UNIX_EPOCH)
}

/// A [`Timestamp`] as the `SystemTime` Postgres stores, truncated to microseconds.
#[must_use]
pub fn sys(value: Timestamp) -> SystemTime {
    let micros = value.as_microsecond();
    let truncated = Timestamp::from_microsecond(micros).unwrap_or(value);
    SystemTime::from(truncated)
}

/// The current time, truncated to microseconds.
#[must_use]
pub fn now() -> Timestamp {
    let t = Timestamp::now();
    Timestamp::from_microsecond(t.as_microsecond()).unwrap_or(t)
}

/// pydantic's JSON form of an aware UTC `datetime`: `2026-01-02T03:04:05Z`,
/// with six fraction digits when there are microseconds.
#[must_use]
pub fn iso_z(value: Timestamp) -> String {
    let dt = value.to_zoned(jiff::tz::TimeZone::UTC).datetime();
    let micros = dt.subsec_nanosecond() / 1000;
    let base = format!(
        "{:04}-{:02}-{:02}T{:02}:{:02}:{:02}",
        dt.year(),
        dt.month(),
        dt.day(),
        dt.hour(),
        dt.minute(),
        dt.second()
    );
    if micros == 0 {
        format!("{base}Z")
    } else {
        format!("{base}.{micros:06}Z")
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pydantic_datetime_format() {
        let t: Timestamp = "2026-01-02T03:04:05.6Z".parse().expect("parses");
        assert_eq!(iso_z(t), "2026-01-02T03:04:05.600000Z");
        let t: Timestamp = "2026-01-02T03:04:05+05:45".parse().expect("parses");
        assert_eq!(iso_z(t), "2026-01-01T21:19:05Z");
    }
}
