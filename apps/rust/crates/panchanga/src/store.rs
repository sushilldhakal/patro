//! A persistent store of daily panchanga payloads (SQLite), under the in-memory
//! day memo: a restarted server answers warm days without recomputing them, and
//! the `POST /v1/generate/panchanga/*` jobs fill it ahead of traffic (Python's
//! `panchanga_cache.sqlite`).
//!
//! Off unless `PATRO_RS_PANCHANGA_CACHE` names a file. Its own file and its own
//! keys: every field of the location is part of the key (Python shared one entry
//! per town and for Kathmandu-near coordinates), and `PAYLOAD_VERSION` retires
//! every row when the payload changes.

use std::{
    io::{Read as _, Write as _},
    sync::{Mutex, PoisonError},
};

use common::retry::Retry;
use rusqlite::{Connection, OptionalExtension, params};
use serde_json::Value;

/// Bump when a code change alters a daily payload.
pub const PAYLOAD_VERSION: &str = "2";

/// Most rows kept: every coordinate a reader sends is a new key, so past this the oldest written go
/// (a row is ~4 KB gzipped, so this is ~400 MB at most).
const MAX_ROWS: i64 = 100_000;
/// Rows written between trims.
const TRIM_EVERY: u64 = 1_000;
static WRITES: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);

struct Store {
    conn: Mutex<Connection>,
}

fn store() -> Option<&'static Store> {
    static STORE: Retry<Store> = Retry::new();
    STORE.get_or_try(|| {
        let path = std::env::var("PATRO_RS_PANCHANGA_CACHE").ok()?;
        let path = path.trim();
        if path.is_empty() {
            return None;
        }
        let conn = Connection::open(path).ok()?;
        conn.execute_batch(
            "PRAGMA journal_mode=WAL;
                 CREATE TABLE IF NOT EXISTS days (
                     key TEXT PRIMARY KEY,
                     city_id INTEGER NOT NULL,
                     payload BLOB NOT NULL
                 );",
        )
        .ok()?;
        // Rows of an older payload version can never be read again.
        let _ = conn.execute(
            "DELETE FROM days WHERE substr(key, 1, length(?1)) <> ?1",
            params![versioned("")],
        );
        trim(&conn, MAX_ROWS);
        Some(Store {
            conn: Mutex::new(conn),
        })
    })
}

/// Whether the store is configured.
#[must_use]
pub fn enabled() -> bool {
    store().is_some()
}

fn versioned(key: &str) -> String {
    format!("v{PAYLOAD_VERSION}|{key}")
}

/// The stored payload for `key`, if any.
#[must_use]
pub fn get(key: &str) -> Option<Value> {
    let store = store()?;
    let blob: Vec<u8> = store
        .conn
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
        .query_row(
            "SELECT payload FROM days WHERE key = ?1",
            params![versioned(key)],
            |row| row.get(0),
        )
        .optional()
        .ok()??;
    let mut text = String::new();
    flate2::read::GzDecoder::new(&blob[..])
        .read_to_string(&mut text)
        .ok()?;
    serde_json::from_str(&text).ok()
}

/// Whether `key` is stored.
#[must_use]
pub fn contains(key: &str) -> bool {
    store().is_some_and(|store| {
        store
            .conn
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .query_row(
                "SELECT 1 FROM days WHERE key = ?1",
                params![versioned(key)],
                |_| Ok(()),
            )
            .optional()
            .ok()
            .flatten()
            .is_some()
    })
}

/// Stores `payload` for `key` (a failure is ignored: the store is a cache).
pub fn put(key: &str, city_id: Option<i64>, payload: &Value) {
    if let Ok(text) = serde_json::to_string(payload) {
        put_text(key, city_id, &text);
    }
}

/// [`put`] for a payload already written as JSON text.
pub fn put_text(key: &str, city_id: Option<i64>, text: &str) {
    let Some(store) = store() else {
        return;
    };
    let mut enc = flate2::write::GzEncoder::new(Vec::new(), flate2::Compression::new(6));
    if enc.write_all(text.as_bytes()).is_err() {
        return;
    }
    let Ok(blob) = enc.finish() else {
        return;
    };
    let conn = store.conn.lock().unwrap_or_else(PoisonError::into_inner);
    let _ = conn.execute(
        "INSERT OR REPLACE INTO days (key, city_id, payload) VALUES (?1, ?2, ?3)",
        params![versioned(key), city_id.unwrap_or(0), blob],
    );
    if WRITES.fetch_add(1, std::sync::atomic::Ordering::Relaxed) % TRIM_EVERY == TRIM_EVERY - 1 {
        trim(&conn, MAX_ROWS);
    }
}

/// Deletes the oldest-written rows past `max` (a replace gets a new rowid, so rowid order is write order).
fn trim(conn: &Connection, max: i64) {
    let _ = conn.execute(
        "DELETE FROM days WHERE rowid <= (SELECT rowid FROM days ORDER BY rowid DESC LIMIT 1 OFFSET ?1)",
        params![max],
    );
}

/// `cache_stats`: `{"enabled", "rows", "cities"}`.
#[must_use]
pub fn stats() -> Value {
    let Some(store) = store() else {
        return serde_json::json!({"enabled": false, "rows": 0, "cities": 0});
    };
    let conn = store.conn.lock().unwrap_or_else(PoisonError::into_inner);
    let count = |sql: &str| -> i64 { conn.query_row(sql, [], |row| row.get(0)).unwrap_or(0) };
    serde_json::json!({
        "enabled": true,
        "rows": count("SELECT COUNT(*) FROM days"),
        "cities": count("SELECT COUNT(DISTINCT city_id) FROM days WHERE city_id != 0"),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn trim_keeps_the_newest_rows() {
        let conn = Connection::open_in_memory().expect("db");
        conn.execute_batch("CREATE TABLE days (key TEXT PRIMARY KEY, city_id INTEGER NOT NULL, payload BLOB NOT NULL);")
            .expect("table");
        for i in 0..10 {
            conn.execute(
                "INSERT OR REPLACE INTO days VALUES (?1, 0, x'00')",
                params![format!("k{i}")],
            )
            .expect("row");
        }
        // Rewriting k0 makes it the newest.
        conn.execute("INSERT OR REPLACE INTO days VALUES ('k0', 0, x'00')", [])
            .expect("row");
        trim(&conn, 3);
        let mut keys: Vec<String> = conn
            .prepare("SELECT key FROM days ORDER BY key")
            .expect("query")
            .query_map([], |r| r.get(0))
            .expect("rows")
            .map(Result::unwrap)
            .collect();
        keys.sort();
        assert_eq!(keys, ["k0", "k8", "k9"]);
        trim(&conn, 3);
        assert_eq!(
            conn.query_row("SELECT COUNT(*) FROM days", [], |r| r.get::<_, i64>(0))
                .expect("count"),
            3
        );
    }
}
