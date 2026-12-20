//! Keeps each iPhone's Panchanga card under the Lock Screen clock (a Live Activity) up with the app
//! closed. iOS ends a Live Activity after 8 hours and only the open app may start one locally, so the
//! app sends its card content for the days ahead with two push tokens (`POST /v1/card/sync`): the one
//! that starts a card (push-to-start, iOS 17.2+) and the running card's own. Once a minute this starts
//! a fresh card before the limit, ends the old one, and updates the running card when its entry changes.
//! The app computes every entry; the server only sends them at their time.

use std::{
    fmt,
    sync::{Arc, Mutex},
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use axum::{
    Json,
    extract::State,
    http::{HeaderMap, StatusCode},
    response::Response,
};
use rusqlite::{Connection, ToSql, params};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};

use common::retry::Retry;

use crate::{respond::detail, state::AppState};

/// A fresh card this long after the last one started, half an hour inside iOS's 8 hours.
const RESTART_AFTER_MS: i64 = 7 * 3_600_000 + 1_800_000;
/// Past the last entry by this much the content is too old to put up again.
const GIVE_UP_AFTER_MS: i64 = 36 * 3_600_000;
const TICK: Duration = Duration::from_secs(60);
/// Pushes in flight at once, and how long one round may take before the rest wait for the next.
const SENDS_AT_ONCE: usize = 16;
const ROUND_DEADLINE: Duration = Duration::from_secs(50);
const TOPIC: &str = "com.vedicpatro.mobile.push-type.liveactivity";
/// expo-widgets' activity type and the name of our card in it.
const ATTRIBUTES: &str = "LiveActivityAttributes";
const CARD: &str = "PanchangaActivity";
const MAX_ENTRIES: usize = 600;
/// APNs takes at most 4 KB per Live Activity push; the props travel escaped inside it.
const MAX_PROPS: usize = 3_000;
/// A phone that has not synced for this long is forgotten.
const FORGET_AFTER_MS: i64 = 30 * 86_400_000;

/// One moment of card content: from `at` (ms) the card shows `props` (JSON the app built).
#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct Entry {
    at: i64,
    props: String,
}

/// What the app sends.
#[derive(Debug, Deserialize)]
pub struct CardSync {
    installation_id: String,
    #[serde(default)]
    sandbox: bool,
    start_token: Option<String>,
    activity_token: Option<String>,
    started_at: Option<i64>,
    #[serde(default)]
    off: bool,
    #[serde(default)]
    entries: Vec<Entry>,
    /// The phone's own secret for this card: the first one sent binds the card, and a sync without it
    /// is refused after that, so knowing an install id is not enough to write on someone's Lock Screen.
    key: Option<String>,
    /// With a key that opens the card: the key it is bound to from now on (rotation).
    new_key: Option<String>,
}

fn key_hash(key: &str) -> String {
    format!("{:x}", Sha256::digest(key.as_bytes()))
}

/// What a sync came to.
#[derive(Debug, PartialEq, Eq)]
enum Stored {
    Ok,
    /// The card is bound to another key, and the sync did not prove it is that phone.
    Refused,
}

fn schema(c: &Connection) -> rusqlite::Result<()> {
    c.execute_batch(
        "CREATE TABLE IF NOT EXISTS cards (
           id TEXT PRIMARY KEY, sandbox INTEGER NOT NULL, start_token TEXT,
           activity_token TEXT, started_at INTEGER, sent_at INTEGER,
           off INTEGER NOT NULL, entries TEXT NOT NULL, updated INTEGER NOT NULL)",
    )?;
    // Added later; fails harmlessly once the column is there.
    let _ = c.execute("ALTER TABLE cards ADD COLUMN key_hash TEXT", []);
    Ok(())
}

/// Writes a sync in one statement, so the bind check and the write cannot be split by another sync.
/// An existing card is written only when it is unbound (an app from before keys), the key opens it,
/// or the sync carries the push-to-start token stored for it: a secret Apple gives only that phone,
/// which lets a phone that lost its key (app storage wiped) bind a new one. The key bound afterwards
/// is `new_key` (rotation) or the key sent; a keyless sync leaves an unbound card unbound.
fn upsert(db: &Connection, s: &CardSync, now: i64) -> rusqlite::Result<Stored> {
    let entries: Vec<&Entry> = s.entries.iter().take(MAX_ENTRIES).collect();
    let shown = current(&s.entries, now).map(|(e, _)| e.at);
    let json = serde_json::to_string(&entries)
        .map_err(|e| rusqlite::Error::ToSqlConversionFailure(Box::new(e)))?;
    let start = s.start_token.as_deref().filter(|t| is_hex(t));
    let activity = s.activity_token.as_deref().filter(|t| is_hex(t));
    let key = s.key.as_deref().map(key_hash);
    let next = s.new_key.as_deref().map(key_hash).or_else(|| key.clone());
    let changed = db.execute(
        "INSERT INTO cards (id, sandbox, start_token, activity_token, started_at, sent_at, off, entries, updated, key_hash)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?11)
         ON CONFLICT(id) DO UPDATE SET
           key_hash = COALESCE(?11, key_hash),
           sandbox = excluded.sandbox,
           start_token = COALESCE(excluded.start_token, start_token),
           activity_token = CASE WHEN excluded.off THEN NULL ELSE COALESCE(excluded.activity_token, activity_token) END,
           started_at = MAX(COALESCE(excluded.started_at, 0), COALESCE(started_at, 0)),
           sent_at = excluded.sent_at, off = excluded.off, entries = excluded.entries, updated = excluded.updated
         WHERE key_hash IS NULL OR key_hash = ?10 OR (?3 IS NOT NULL AND start_token = ?3)",
        params![s.installation_id, s.sandbox, start, activity, s.started_at, shown, s.off, json, now, key, next],
    )?;
    Ok(if changed == 0 {
        Stored::Refused
    } else {
        Stored::Ok
    })
}

/// The card store and the APNs sender.
#[derive(Clone, Default)]
pub struct CardPush {
    inner: Arc<Inner>,
}

#[derive(Default)]
struct Inner {
    db: Retry<Mutex<Connection>>,
    apns: Retry<Apns>,
}

impl fmt::Debug for CardPush {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("CardPush")
    }
}

struct Apns {
    client: reqwest::Client,
    key: jsonwebtoken::EncodingKey,
    key_id: String,
    team: String,
    /// The signed token and when it was made (s); Apple wants a new one at most hourly.
    jwt: Mutex<(i64, String)>,
}

/// What a push came to.
enum Sent {
    Ok,
    /// The token is dead (uninstalled, card gone): forget it.
    Gone,
    Failed,
}

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| i64::try_from(d.as_millis()).unwrap_or(i64::MAX))
}

fn is_hex(token: &str) -> bool {
    (32..=400).contains(&token.len()) && token.bytes().all(|b| b.is_ascii_hexdigit())
}

/// The entry on show at `now` (the first one before they begin) and the next one's time.
fn current(entries: &[Entry], now: i64) -> Option<(&Entry, Option<i64>)> {
    let i = entries.iter().rposition(|e| e.at <= now).unwrap_or(0);
    let cur = entries.get(i)?;
    Some((cur, entries.get(i + 1).map(|e| e.at)))
}

impl CardPush {
    /// Builds the service; the store opens on first use.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Runs `f` on the store (`PATRO_RS_CARD_DB`, default `cards.sqlite`); `None` when it cannot open.
    fn with_db<T>(&self, f: impl FnOnce(&Connection) -> rusqlite::Result<T>) -> Option<T> {
        let db = self.inner.db.get_or_try(|| {
            let path = std::env::var("PATRO_RS_CARD_DB").unwrap_or_else(|_| "cards.sqlite".into());
            let open = || -> rusqlite::Result<Connection> {
                let c = Connection::open(&path)?;
                c.execute_batch("PRAGMA journal_mode=WAL;")?;
                schema(&c)?;
                Ok(c)
            };
            open()
                .inspect_err(|error| tracing::error!(%error, path, "card store did not open"))
                .ok()
                .map(Mutex::new)
        });
        let conn = db?.lock().ok()?;
        f(&conn)
            .inspect_err(|error| tracing::warn!(%error, "card store"))
            .ok()
    }

    /// The APNs key (`PATRO_RS_APNS_KEY` = path of the .p8, `PATRO_RS_APNS_KEY_ID`, `PATRO_RS_APNS_TEAM`).
    fn apns(&self) -> Option<&Apns> {
        self.inner.apns.get_or_try(|| {
            let path = std::env::var("PATRO_RS_APNS_KEY").ok()?;
            let key_id = std::env::var("PATRO_RS_APNS_KEY_ID").ok()?;
            let team = std::env::var("PATRO_RS_APNS_TEAM").unwrap_or_else(|_| "H6AS5X74R2".into());
            let pem = std::fs::read(&path)
                .inspect_err(|error| tracing::error!(%error, path, "APNs key unreadable"))
                .ok()?;
            let key = jsonwebtoken::EncodingKey::from_ec_pem(&pem)
                .inspect_err(|error| tracing::error!(%error, "APNs key is not an EC key"))
                .ok()?;
            let client = reqwest::Client::builder()
                .timeout(Duration::from_secs(15))
                .build()
                .ok()?;
            Some(Apns {
                client,
                key,
                key_id,
                team,
                jwt: Mutex::new((0, String::new())),
            })
        })
    }

    /// Whether the card store already holds `id`; `None` when the store cannot be read.
    fn exists(&self, id: &str) -> Option<bool> {
        self.with_db(|db| {
            db.query_row("SELECT 1 FROM cards WHERE id = ?1", [id], |_| Ok(()))
                .map(|()| true)
                .or_else(|e| match e {
                    rusqlite::Error::QueryReturnedNoRows => Ok(false),
                    other => Err(other),
                })
        })
    }

    /// Stores what the app sent (the entry it shows now counts as sent: the app just put it up).
    /// `None` when the store failed: the caller refuses rather than guessing.
    fn store(&self, s: &CardSync) -> Option<Stored> {
        self.with_db(|db| upsert(db, s, now_ms()))
    }

    /// Starts the minute loop that sends the pushes; idle until an APNs key is configured.
    pub fn spawn_sender(&self) {
        let service = self.clone();
        tokio::spawn(async move {
            if service.apns().is_none() {
                tracing::warn!(
                    "PATRO_RS_APNS_KEY / PATRO_RS_APNS_KEY_ID not set — Lock Screen cards are not renewed"
                );
                return;
            }
            loop {
                service.tick().await;
                tokio::time::sleep(TICK).await;
            }
        });
    }

    async fn tick(&self) {
        type Row = (
            String,
            bool,
            Option<String>,
            Option<String>,
            i64,
            Option<i64>,
            String,
        );
        self.write(
            "DELETE FROM cards WHERE updated < ?1",
            &[&(now_ms() - FORGET_AFTER_MS)],
        );
        let rows: Vec<Row> = self
            .with_db(|db| {
                let mut stmt = db.prepare_cached(
                    "SELECT id, sandbox, start_token, activity_token, COALESCE(started_at, 0), sent_at, entries
                     FROM cards WHERE off = 0 AND (start_token IS NOT NULL OR activity_token IS NOT NULL)",
                )?;
                stmt.query_map([], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?, r.get(4)?, r.get(5)?, r.get(6)?)))?
                    .collect()
            })
            .unwrap_or_default();
        let now = now_ms();
        let mut running = tokio::task::JoinSet::new();
        let round = async {
            for row in rows {
                if running.len() >= SENDS_AT_ONCE {
                    running.join_next().await;
                }
                let card = self.clone();
                running.spawn(async move { card.renew(row, now).await });
            }
            while running.join_next().await.is_some() {}
        };
        if tokio::time::timeout(ROUND_DEADLINE, round).await.is_err() {
            tracing::warn!("card round ran past its deadline; the rest go next minute");
        }
    }

    /// Sends what one card needs this minute.
    async fn renew(
        &self,
        (id, sandbox, start, activity, started_at, sent_at, entries): (
            String,
            bool,
            Option<String>,
            Option<String>,
            i64,
            Option<i64>,
            String,
        ),
        now: i64,
    ) {
        {
            let host = if sandbox {
                "api.sandbox.push.apple.com"
            } else {
                "api.push.apple.com"
            };
            let Ok(entries) = serde_json::from_str::<Vec<Entry>>(&entries) else {
                return;
            };
            let Some((cur, next)) = current(&entries, now) else {
                return;
            };
            if now - cur.at > GIVE_UP_AFTER_MS {
                return;
            }
            // Empty props: no card now (weather mode with nothing coming). End the one that is up, once, with
            // the last content it showed; the next card is started fresh when the weather comes.
            if cur.props.is_empty() {
                if sent_at != Some(cur.at) {
                    let shown = entries
                        .iter()
                        .rev()
                        .find(|e| e.at <= now && !e.props.is_empty());
                    if let (Some(token), Some(last)) = (&activity, shown) {
                        self.send(host, token, "end", last, None).await;
                    }
                    self.write(
                        "UPDATE cards SET started_at = 0, sent_at = ?2, activity_token = NULL WHERE id = ?1",
                        &[&id, &cur.at],
                    );
                }
                return;
            }
            if now - started_at >= RESTART_AFTER_MS {
                let Some(token) = start else { return };
                match self.send(host, &token, "start", cur, next).await {
                    Sent::Ok => {
                        if let Some(old) = &activity {
                            self.send(host, old, "end", cur, None).await;
                        }
                        self.write(
                            "UPDATE cards SET started_at = ?2, sent_at = ?3, activity_token = NULL WHERE id = ?1",
                            &[&id, &now, &cur.at],
                        );
                    }
                    Sent::Gone => {
                        self.write("UPDATE cards SET start_token = NULL WHERE id = ?1", &[&id]);
                    }
                    Sent::Failed => {}
                }
            } else if let Some(token) = activity
                && sent_at != Some(cur.at)
            {
                match self.send(host, &token, "update", cur, next).await {
                    Sent::Ok => self.write(
                        "UPDATE cards SET sent_at = ?2 WHERE id = ?1",
                        &[&id, &cur.at],
                    ),
                    Sent::Gone => self.write(
                        "UPDATE cards SET activity_token = NULL WHERE id = ?1",
                        &[&id],
                    ),
                    Sent::Failed => {}
                }
            }
        }
    }

    /// Runs one write on the store.
    fn write(&self, sql: &str, args: &[&dyn ToSql]) {
        self.with_db(|db| db.prepare_cached(sql)?.execute(args));
    }

    async fn send(
        &self,
        host: &str,
        token: &str,
        event: &str,
        cur: &Entry,
        next: Option<i64>,
    ) -> Sent {
        let Some(sender) = self.apns() else {
            return Sent::Failed;
        };
        let Some(jwt) = sender.jwt() else {
            return Sent::Failed;
        };
        let secs = now_ms() / 1000;
        let mut aps = json!({
            "timestamp": secs,
            "event": event,
            "content-state": { "name": CARD, "props": cur.props },
        });
        if let Some(stale) = next {
            aps["stale-date"] = json!(stale / 1000);
        }
        match event {
            "start" => {
                aps["attributes-type"] = json!(ATTRIBUTES);
                aps["attributes"] = json!({ "url": "vedicpatro://" });
                aps["input-push-token"] = json!(1);
            }
            "end" => aps["dismissal-date"] = json!(secs),
            _ => {}
        }
        let reply = sender
            .client
            .post(format!("https://{host}/3/device/{token}"))
            .header("authorization", format!("bearer {jwt}"))
            .header("apns-push-type", "liveactivity")
            .header("apns-topic", TOPIC)
            .header("apns-priority", "10")
            .json(&json!({ "aps": aps }))
            .send()
            .await;
        match reply {
            Ok(r) if r.status().is_success() => Sent::Ok,
            Ok(r) => {
                let status = r.status();
                let reason = common::capped::json::<Value>(r, 64 << 10)
                    .await
                    .ok()
                    .and_then(|v| v["reason"].as_str().map(str::to_owned))
                    .unwrap_or_default();
                tracing::warn!(%status, reason, event, "APNs refused a card push");
                if status == StatusCode::GONE
                    || reason == "BadDeviceToken"
                    || reason == "Unregistered"
                {
                    Sent::Gone
                } else {
                    Sent::Failed
                }
            }
            Err(error) => {
                tracing::warn!(%error, "APNs unreachable");
                Sent::Failed
            }
        }
    }
}

impl Apns {
    /// The provider token, signed again after 40 minutes.
    fn jwt(&self) -> Option<String> {
        let now = now_ms() / 1000;
        let mut cached = self.jwt.lock().ok()?;
        if now - cached.0 > 2400 {
            let mut header = jsonwebtoken::Header::new(jsonwebtoken::Algorithm::ES256);
            header.kid = Some(self.key_id.clone());
            let token =
                jsonwebtoken::encode(&header, &json!({ "iss": self.team, "iat": now }), &self.key)
                    .inspect_err(|error| tracing::error!(%error, "APNs token not signed"))
                    .ok()?;
            *cached = (now, token);
        }
        Some(cached.1.clone())
    }
}

/// `POST /v1/card/sync`: the app's card content and tokens. Anonymous, keyed by the install id.
pub async fn sync(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<CardSync>,
) -> Response {
    let id_ok = (8..=64).contains(&body.installation_id.len())
        && body
            .installation_id
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'-');
    if !id_ok || body.entries.iter().any(|e| e.props.len() > MAX_PROPS) {
        return detail(StatusCode::UNPROCESSABLE_ENTITY, "bad card");
    }
    let card = state.card.clone();
    // Anonymous, so new install ids are rationed per address (updates to known ones are not):
    // without it a script could fill the store with ids. Installs are rare even behind a carrier NAT.
    let address = crate::limit::address(&headers, None);
    // Fails closed: a store that cannot be read or written answers 503, never an unchecked write.
    match tokio::task::spawn_blocking(move || {
        let exists = card.exists(&body.installation_id)?;
        if !exists && !crate::limit::allow(&format!("card-new:{address}"), 30, crate::limit::HOUR) {
            return Some(Err(()));
        }
        card.store(&body).map(Ok)
    })
    .await
    {
        Ok(Some(Ok(Stored::Ok))) => detail(StatusCode::OK, "ok"),
        Ok(Some(Ok(Stored::Refused))) => {
            detail(StatusCode::FORBIDDEN, "card belongs to another phone")
        }
        Ok(Some(Err(()))) => detail(StatusCode::TOO_MANY_REQUESTS, "too many new cards"),
        _ => detail(StatusCode::SERVICE_UNAVAILABLE, "card store unavailable"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sync(key: Option<&str>, new_key: Option<&str>, start: Option<&str>) -> CardSync {
        serde_json::from_value(serde_json::json!({
            "installation_id": "install-0001", "sandbox": false, "start_token": start,
            "key": key, "new_key": new_key, "entries": [],
        }))
        .expect("sync")
    }

    #[test]
    fn a_bound_card_opens_only_to_its_key_or_its_phone() {
        let db = Connection::open_in_memory().expect("db");
        schema(&db).expect("schema");
        let token = "ab".repeat(32);
        // An app from before keys, then the first key binds it.
        assert_eq!(upsert(&db, &sync(None, None, None), 1), Ok(Stored::Ok));
        assert_eq!(
            upsert(&db, &sync(None, None, None), 2),
            Ok(Stored::Ok),
            "unbound stays open"
        );
        assert_eq!(
            upsert(&db, &sync(Some("phone"), None, Some(&token)), 3),
            Ok(Stored::Ok)
        );
        assert_eq!(
            upsert(&db, &sync(Some("guess"), None, None), 4),
            Ok(Stored::Refused)
        );
        assert_eq!(
            upsert(&db, &sync(None, None, None), 5),
            Ok(Stored::Refused),
            "no key, no write"
        );
        assert_eq!(
            upsert(&db, &sync(Some("phone"), None, None), 6),
            Ok(Stored::Ok)
        );
        // Rotation: the old key opens it once more and binds the new one.
        assert_eq!(
            upsert(&db, &sync(Some("phone"), Some("phone-2"), None), 7),
            Ok(Stored::Ok)
        );
        assert_eq!(
            upsert(&db, &sync(Some("phone"), None, None), 8),
            Ok(Stored::Refused)
        );
        assert_eq!(
            upsert(&db, &sync(Some("phone-2"), None, None), 9),
            Ok(Stored::Ok)
        );
        // Lost key: the phone's own push-to-start token proves it and binds the new key.
        assert_eq!(
            upsert(&db, &sync(Some("fresh"), None, Some(&token)), 10),
            Ok(Stored::Ok)
        );
        assert_eq!(
            upsert(&db, &sync(Some("fresh"), None, None), 11),
            Ok(Stored::Ok)
        );
        assert_eq!(
            upsert(&db, &sync(Some("other"), None, Some(&"cd".repeat(32))), 12),
            Ok(Stored::Refused),
            "another phone's token"
        );
        // A refused sync wrote nothing.
        let updated: i64 = db
            .query_row("SELECT updated FROM cards", [], |r| r.get(0))
            .expect("row");
        assert_eq!(updated, 11);
    }

    #[test]
    fn current_entry_and_next() {
        let e = |at| Entry {
            at,
            props: String::new(),
        };
        let list = [e(10), e(20), e(30)];
        assert_eq!(
            current(&list, 5).map(|(c, n)| (c.at, n)),
            Some((10, Some(20)))
        );
        assert_eq!(
            current(&list, 25).map(|(c, n)| (c.at, n)),
            Some((20, Some(30)))
        );
        assert_eq!(current(&list, 99).map(|(c, n)| (c.at, n)), Some((30, None)));
        assert!(current(&[], 1).is_none());
        // A hidden stretch (empty props) is an entry like any other: the tick ends the card there.
        let hidden = [
            e(10),
            Entry {
                at: 20,
                props: "{}".into(),
            },
        ];
        assert!(current(&hidden, 15).is_some_and(|(c, _)| c.props.is_empty()));
        assert!(is_hex(&"ab".repeat(32)) && !is_hex("zz"));
    }
}
