//! Shared month results: `GET`/`PUT /v1/shared/month/{key}`, `DELETE /v1/admin/shared/month/{key}`.
//!
//! The apps work a month out themselves (sunrise, angas, festivals ...). Once one device has, the
//! result is worth keeping for everyone else at the same place: the key is the calculation, the BS
//! month and the place snapped to 0.01 degree (the device computes at the snapped place, so every
//! device makes the same bytes). The server does no maths here and trusts nobody: it checks only that
//! a submission is well formed and for the month its key names, and counts who sent which bytes.
//!
//! A month goes through two stages, and only the second is ever served:
//! - **pending** (`pending/{key}.json`, never served): `VOTES_NEEDED` different callers sent the
//!   same bytes and no rival bytes have two callers. Kept on disk so its age survives a restart.
//! - **checked** (`checked/{key}.json`, served immutable): at least `CHECK_AGE` old, `CHECK_VOTES`
//!   different callers agree, and still no rival with two callers. Devices keep sending their own
//!   bytes while a month is not served, so a forged month meets the honest devices' votes first:
//!   two of them with other bytes drop it (the devices then simply compute, as they do on a miss).
//!
//! A caller is its IPv4 address, or its IPv6 /64 (one home or phone gets a whole /64, so counting
//! single IPv6 addresses would hand one person unlimited votes). Stored files are capped in count
//! and bytes, pending votes in keys, bodies per key and age. An admin can purge a key.
//!
//! Off unless `PATRO_RS_SHARED_DIR` names a folder: `GET` is then a 404 and `PUT` a 503.

use std::{
    collections::{HashMap, HashSet},
    net::{IpAddr, SocketAddr},
    path::{Path as FsPath, PathBuf},
    sync::{LazyLock, Mutex},
    time::{Duration, Instant, SystemTime},
};

use axum::{
    Extension,
    body::Bytes,
    extract::{ConnectInfo, Path, State},
    http::{HeaderMap, StatusCode, header},
    response::Response,
};
use regex::Regex;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};

use crate::{
    handlers::{account::layer, analytics::admin},
    limit::address,
    respond::detail,
    state::AppState,
};

/// Different callers that must send the same bytes before a month is kept (not yet served).
const VOTES_NEEDED: usize = 5;
/// Different callers that must agree before a kept month is served.
const CHECK_VOTES: usize = 10;
/// How long a kept month waits before it may be served, so honest devices can outvote it.
const CHECK_AGE: Duration = Duration::from_secs(24 * 3600);
/// Callers with other bytes than the most-sent ones that stop a month being kept or served (and
/// drop a kept one). Two callers can so keep a month unserved: the devices then compute it, as on a miss.
const RIVALS_TO_DROP: usize = 2;
/// Different bodies counted per key; more are ignored.
const MAX_BODIES_PER_KEY: usize = 8;
/// Pending votes for a key are forgotten after this.
const PENDING_TTL: Duration = Duration::from_secs(14 * 24 * 3600);
/// Largest submission (a lite month is about 35 KB; a full week of festivals fits well under).
const MAX_BODY: usize = 160 * 1024;
/// Keys with votes pending at once (a flood cannot grow memory without limit).
const MAX_PENDING: usize = 20_000;
/// Files kept (pending + checked) and their bytes.
const MAX_FILES: u64 = 100_000;
const MAX_BYTES: u64 = 4 << 30;
/// Row fields every day must carry.
const ROW_KEYS: &[&str] = &[
    "day",
    "date_ad",
    "weekday",
    "tithi",
    "paksha",
    "nakshatra",
    "yoga",
    "karana",
    "chandra_rashi",
    "sunrise",
    "sunset",
    "festivals",
];

struct Pending {
    first_seen: Instant,
    /// Hash of the bytes -> the callers (hashed) that sent them, at most `CHECK_VOTES` each.
    votes: HashMap<String, HashSet<String>>,
}

static PENDING: LazyLock<Mutex<HashMap<String, Pending>>> = LazyLock::new(Mutex::default);

/// Files and bytes kept, counted from the folder once, then kept up to date.
static STORED: Mutex<Option<(u64, u64)>> = Mutex::new(None);

/// Exactly what the apps send (`monthKey` in `packages/domain/src/festivals/local-calendar.ts`):
/// `{surya|drik-ayanamsha}.{bs_year}.{month}.{n|s}{lat*100}.{e|w}{lon*100}.{x0|x1}.{zone}.m{engine}`.
static KEY: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(
        r"^(?:surya|drik-[a-z_]{2,16})\.(\d{4})\.([1-9]|1[0-2])\.([ns])(0|[1-9]\d{0,3})\.([ew])(0|[1-9]\d{0,4})\.x[01]\.[A-Za-z0-9_-]{1,48}\.m[1-9]\d?$",
    )
    .expect("valid regex")
});

fn dir() -> Option<PathBuf> {
    std::env::var_os("PATRO_RS_SHARED_DIR")
        .filter(|v| !v.is_empty())
        .map(PathBuf::from)
}

/// The key's BS year and month, or `None` unless it is spelled exactly as the apps spell it (one
/// spelling per month and place, so keys cannot be minted to fill the disk).
fn parse_key(key: &str) -> Option<(i32, u32)> {
    let c = KEY.captures(key)?;
    let year: i32 = c[1].parse().ok()?;
    let month: u32 = c[2].parse().ok()?;
    let lat: u32 = c[4].parse().ok()?;
    let lon: u32 = c[6].parse().ok()?;
    // The apps write 0 as n0/e0, never s0/w0.
    let zero_signed = (&c[3] == "s" && lat == 0) || (&c[5] == "w" && lon == 0);
    ((1900..=2200).contains(&year) && lat <= 9000 && lon <= 18000 && !zero_signed)
        .then_some((year, month))
}

/// Any key a file may have been kept under (older, looser spellings included), for the admin purge.
fn purgeable(key: &str) -> bool {
    !key.is_empty()
        && key.len() <= 96
        && !key.starts_with('.')
        && key
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | '.'))
}

fn pending_path(root: &FsPath, key: &str) -> PathBuf {
    root.join("pending").join(format!("{key}.json"))
}

fn checked_path(root: &FsPath, key: &str) -> PathBuf {
    root.join("checked").join(format!("{key}.json"))
}

/// The same checks for every submission: shape, and that it is the month the key names.
fn well_formed(body: &[u8], year: i32, month: u32) -> bool {
    let Ok(v) = serde_json::from_slice::<Value>(body) else {
        return false;
    };
    let ok_header = v["year_bs"].as_i64() == Some(i64::from(year))
        && v["month_bs"].as_u64() == Some(u64::from(month))
        && v["grid_mode"].as_str() == Some("full_panchanga");
    let Some(rows) = v["calendar"].as_array() else {
        return false;
    };
    let length = v["month_length"].as_u64().unwrap_or(0);
    ok_header
        && (28..=32).contains(&rows.len())
        && rows.len() as u64 == length
        && rows.iter().enumerate().all(|(i, r)| {
            r["day"].as_u64() == Some(i as u64 + 1) && ROW_KEYS.iter().all(|k| r.get(*k).is_some())
        })
}

fn hex(bytes: &[u8]) -> String {
    use std::fmt::Write as _;
    Sha256::digest(bytes)
        .iter()
        .fold(String::new(), |mut out, b| {
            let _ = write!(out, "{b:02x}");
            out
        })
}

/// Who votes: an IPv4 address, or the /64 an IPv6 address is in.
fn voter(addr: &str) -> String {
    match addr.parse::<IpAddr>() {
        Ok(IpAddr::V6(v6)) => v6.to_ipv4_mapped().map_or_else(
            || {
                let s = v6.segments();
                format!("{:x}:{:x}:{:x}:{:x}::/64", s[0], s[1], s[2], s[3])
            },
            |v4| v4.to_string(),
        ),
        Ok(IpAddr::V4(v4)) => v4.to_string(),
        Err(_) => addr.to_owned(),
    }
}

/// `GET /v1/shared/month/{key}` (production nginx serves `checked/` itself).
pub(crate) async fn get_month(Path(key): Path<String>) -> Response {
    let (Some(root), Some(_)) = (dir(), parse_key(&key)) else {
        return not_found();
    };
    let path = checked_path(&root, &key);
    match tokio::task::spawn_blocking(move || std::fs::read(path)).await {
        Ok(Ok(bytes)) => Response::builder()
            .status(StatusCode::OK)
            .header(header::CONTENT_TYPE, "application/json")
            .header(header::CACHE_CONTROL, "public, max-age=31536000, immutable")
            .body(axum::body::Body::from(bytes))
            .unwrap_or_else(|_| {
                detail(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "could not build response",
                )
            }),
        _ => not_found(),
    }
}

fn not_found() -> Response {
    let mut r = detail(StatusCode::NOT_FOUND, "not stored");
    r.headers_mut().insert(
        header::CACHE_CONTROL,
        header::HeaderValue::from_static("public, max-age=300"),
    );
    r
}

/// `PUT /v1/shared/month/{key}`: a vote for these bytes.
pub(crate) async fn put_month(
    Path(key): Path<String>,
    headers: HeaderMap,
    peer: Option<Extension<ConnectInfo<SocketAddr>>>,
    body: Bytes,
) -> Response {
    let Some(root) = dir() else {
        return detail(StatusCode::SERVICE_UNAVAILABLE, "shared results are off");
    };
    let Some((year, month)) = parse_key(&key) else {
        return detail(StatusCode::BAD_REQUEST, "bad key");
    };
    if body.len() > MAX_BODY || !well_formed(&body, year, month) {
        return detail(StatusCode::UNPROCESSABLE_ENTITY, "not a month for this key");
    }
    let caller = hex(voter(&address(&headers, peer.map(|Extension(ConnectInfo(a))| a))).as_bytes());
    store_vote(&root, &key, caller, body).await
}

/// What a vote leads to, decided under the lock and done on disk after it.
enum Step {
    Counted,
    /// Keep these bytes as pending; or serve them when `serve` and the pending copy is old enough.
    Keep {
        serve: bool,
    },
    /// Rival bytes have enough callers: whatever is pending for the key is dropped.
    Drop,
}

/// Counts one caller's vote for these bytes and moves the month along its stages.
async fn store_vote(root: &FsPath, key: &str, caller: String, body: Bytes) -> Response {
    let root = root.to_owned();
    let key = key.to_owned();
    let checked = checked_path(&root, &key);
    if checked.exists() {
        return accepted("stored");
    }
    let digest = hex(&body);
    let step = {
        let Ok(mut pending) = PENDING.lock() else {
            return detail(StatusCode::INTERNAL_SERVER_ERROR, "busy");
        };
        if pending.len() >= MAX_PENDING && !pending.contains_key(&key) {
            pending.retain(|_, p| p.first_seen.elapsed() < PENDING_TTL);
            if pending.len() >= MAX_PENDING {
                return detail(StatusCode::SERVICE_UNAVAILABLE, "busy");
            }
        }
        let entry = pending
            .entry(key.clone())
            .and_modify(|p| {
                if p.first_seen.elapsed() >= PENDING_TTL {
                    p.votes.clear();
                    p.first_seen = Instant::now();
                }
            })
            .or_insert_with(|| Pending {
                first_seen: Instant::now(),
                votes: HashMap::new(),
            });
        if entry.votes.len() >= MAX_BODIES_PER_KEY && !entry.votes.contains_key(&digest) {
            return accepted("counted");
        }
        let callers = entry.votes.entry(digest.clone()).or_default();
        if callers.len() < CHECK_VOTES {
            callers.insert(caller);
        }
        let mine = callers.len();
        let total: usize = entry.votes.values().map(HashSet::len).sum();
        let lead = entry.votes.values().map(HashSet::len).max().unwrap_or(0);
        // Callers who sent other bytes than the most-sent ones: two of them make the key disputed.
        if total - lead >= RIVALS_TO_DROP {
            Step::Drop
        } else if mine == lead && mine >= VOTES_NEEDED {
            Step::Keep {
                serve: mine >= CHECK_VOTES,
            }
        } else {
            Step::Counted
        }
    };
    let (k, d) = (key.clone(), digest);
    let done = tokio::task::spawn_blocking(move || on_disk(&root, &k, &d, &body, &step)).await;
    match done {
        Ok(Ok(state)) => {
            if state == "stored"
                && let Ok(mut pending) = PENDING.lock()
            {
                pending.remove(&key);
            }
            accepted(state)
        }
        Ok(Err(StoreError::Full)) => detail(StatusCode::INSUFFICIENT_STORAGE, "shared store full"),
        _ => detail(StatusCode::INTERNAL_SERVER_ERROR, "could not store"),
    }
}

enum StoreError {
    Full,
    Io,
}

impl From<std::io::Error> for StoreError {
    fn from(_: std::io::Error) -> Self {
        Self::Io
    }
}

/// The disk side of a vote: "counted" or "stored" (served from now on).
fn on_disk(
    root: &FsPath,
    key: &str,
    digest: &str,
    body: &[u8],
    step: &Step,
) -> Result<&'static str, StoreError> {
    migrate(root);
    let pending = pending_path(root, key);
    match step {
        Step::Counted => Ok("counted"),
        Step::Drop => {
            if let Ok(meta) = std::fs::metadata(&pending) {
                std::fs::remove_file(&pending)?;
                account(-1, -i64::try_from(meta.len()).unwrap_or(0));
            }
            Ok("counted")
        }
        Step::Keep { serve } => {
            let same = std::fs::read(&pending).is_ok_and(|k| hex(&k) == digest);
            if same {
                let age = std::fs::metadata(&pending)
                    .and_then(|m| m.modified())
                    .ok()
                    .and_then(|t| SystemTime::now().duration_since(t).ok())
                    .unwrap_or_default();
                if *serve && age >= CHECK_AGE {
                    let checked = checked_path(root, key);
                    if let Some(parent) = checked.parent() {
                        std::fs::create_dir_all(parent)?;
                    }
                    std::fs::rename(&pending, &checked)?;
                    return Ok("stored");
                }
                return Ok("counted");
            }
            // Nothing pending yet, or other bytes that lost their lead: keep these (the age restarts).
            let old = std::fs::metadata(&pending).map(|m| m.len()).ok();
            let grow = i64::try_from(body.len()).unwrap_or(i64::MAX)
                - old.map_or(0, |n| i64::try_from(n).unwrap_or(0));
            if !room(root, i64::from(old.is_none()), grow) {
                return Err(StoreError::Full);
            }
            if let Some(parent) = pending.parent() {
                std::fs::create_dir_all(parent)?;
            }
            let tmp = pending.with_extension("tmp");
            std::fs::write(&tmp, body)?;
            std::fs::rename(&tmp, &pending)?;
            account(i64::from(old.is_none()), grow);
            Ok("counted")
        }
    }
}

/// Months kept before the two stages were `month/{key}.json` and were served on three votes: they
/// become pending, so they are served again only once checked.
fn migrate(root: &FsPath) {
    let old = root.join("month");
    let new = root.join("pending");
    if old.is_dir() && !new.exists() {
        let _ = std::fs::rename(&old, &new);
    }
}

/// Files and bytes kept now (pending + checked), counted from disk the first time.
fn stored(root: &FsPath) -> (u64, u64) {
    let Ok(mut s) = STORED.lock() else {
        return (MAX_FILES, MAX_BYTES);
    };
    *s.get_or_insert_with(|| {
        ["pending", "checked"]
            .iter()
            .filter_map(|d| std::fs::read_dir(root.join(d)).ok())
            .flatten()
            .filter_map(|e| e.ok()?.metadata().ok())
            .fold((0, 0), |(n, b), m| (n + 1, b + m.len()))
    })
}

fn room(root: &FsPath, files: i64, bytes: i64) -> bool {
    let (n, b) = stored(root);
    n.saturating_add_signed(files) <= MAX_FILES && b.saturating_add_signed(bytes) <= MAX_BYTES
}

fn account(files: i64, bytes: i64) {
    if let Ok(mut s) = STORED.lock()
        && let Some((n, b)) = s.as_mut()
    {
        *n = n.saturating_add_signed(files);
        *b = b.saturating_add_signed(bytes);
    }
}

/// `DELETE /v1/admin/shared/month/{key}`: drops a month (checked and pending) and its votes. A
/// checked month stays in Cloudflare until that URL is purged there too.
pub(crate) async fn purge_month(
    State(state): State<AppState>,
    Path(key): Path<String>,
    headers: HeaderMap,
) -> Response {
    let acc = match layer(&state) {
        Ok(acc) => acc,
        Err(r) => return r,
    };
    if let Err(r) = admin(acc, &headers).await {
        return r;
    }
    let Some(root) = dir() else {
        return detail(StatusCode::SERVICE_UNAVAILABLE, "shared results are off");
    };
    if !purgeable(&key) {
        return detail(StatusCode::BAD_REQUEST, "bad key");
    }
    if let Ok(mut pending) = PENDING.lock() {
        pending.remove(&key);
    }
    let k = key.clone();
    let removed = tokio::task::spawn_blocking(move || {
        migrate(&root);
        let mut gone = Vec::new();
        for (name, path) in [
            ("checked", checked_path(&root, &k)),
            ("pending", pending_path(&root, &k)),
        ] {
            if let Ok(meta) = std::fs::metadata(&path)
                && std::fs::remove_file(&path).is_ok()
            {
                account(-1, -i64::try_from(meta.len()).unwrap_or(0));
                gone.push(name);
            }
        }
        gone
    })
    .await
    .unwrap_or_default();
    let body = json!({
        "key": key,
        "removed": removed,
        "cdn_purge": format!("https://www.vedicpatro.com/api/v1/shared/month/{key}"),
    });
    Response::builder()
        .status(StatusCode::OK)
        .header(header::CONTENT_TYPE, "application/json")
        .header(header::CACHE_CONTROL, "no-store")
        .body(axum::body::Body::from(body.to_string()))
        .unwrap_or_else(|_| {
            detail(
                StatusCode::INTERNAL_SERVER_ERROR,
                "could not build response",
            )
        })
}

fn accepted(state: &str) -> Response {
    Response::builder()
        .status(StatusCode::ACCEPTED)
        .header(header::CONTENT_TYPE, "application/json")
        .header(header::CACHE_CONTROL, "no-store")
        .body(axum::body::Body::from(format!(
            "{{\"status\":\"{state}\"}}"
        )))
        .unwrap_or_else(|_| {
            detail(
                StatusCode::INTERNAL_SERVER_ERROR,
                "could not build response",
            )
        })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn month(rows: usize) -> Vec<u8> {
        let calendar: Vec<Value> = (1..=rows)
            .map(|d| {
                serde_json::json!({"day": d, "date_ad": "x", "weekday": "x", "tithi": "x", "paksha": "x",
                "nakshatra": "x", "yoga": "x", "karana": "x", "chandra_rashi": "x", "sunrise": "x",
                "sunset": "x", "festivals": []})
            })
            .collect();
        serde_json::to_vec(
            &serde_json::json!({"year_bs": 2083, "month_bs": 8, "grid_mode": "full_panchanga",
            "month_length": rows, "calendar": calendar}),
        )
        .expect("json")
    }

    #[test]
    fn keys_are_spelled_as_the_apps_spell_them() {
        assert_eq!(
            parse_key("surya.2083.8.n2770.e8532.x0.Asia_Kathmandu.m3"),
            Some((2083, 8))
        );
        assert_eq!(
            parse_key("drik-true_citra.2083.9.n4071.w7401.x1.America_New_York.m3"),
            Some((2083, 9))
        );
        for bad in [
            "../etc.2083.8",
            "surya.2083.13.n2770.e8532.x0.Asia_Kathmandu.m3",
            "surya.1500.1.n2770.e8532.x0.Asia_Kathmandu.m3",
            "surya.2083.08.n2770.e8532.x0.Asia_Kathmandu.m3",
            "surya.2083.8.n02770.e8532.x0.Asia_Kathmandu.m3",
            "surya.2083.8.s0.e8532.x0.Asia_Kathmandu.m3",
            "surya.2083.8.n9100.e8532.x0.Asia_Kathmandu.m3",
            "surya.2083.8.n2770.e8532.x0.Asia_Kathmandu.m3.junk",
            "drik-kp.2083.8.27.70.85.32.0",
        ] {
            assert_eq!(parse_key(bad), None, "{bad}");
        }
    }

    #[test]
    fn ipv6_votes_count_per_64() {
        assert_eq!(voter("2001:db8:1:2:aaaa::1"), voter("2001:db8:1:2:bbbb::9"));
        assert_ne!(voter("2001:db8:1:2::1"), voter("2001:db8:1:3::1"));
        assert_eq!(voter("203.0.113.7"), "203.0.113.7");
        assert_eq!(voter("::ffff:203.0.113.7"), "203.0.113.7");
    }

    fn age(path: &FsPath, by: Duration) {
        let f = std::fs::File::options()
            .write(true)
            .open(path)
            .expect("open");
        f.set_modified(SystemTime::now() - by).expect("mtime");
    }

    #[tokio::test]
    async fn a_month_is_served_only_once_checked() {
        let root = std::env::temp_dir().join(format!("patro-shared-{}", std::process::id()));
        let key = "surya.2083.8.n2770.e8532.x0.Asia_Kathmandu.m3";
        let body = Bytes::from(month(29));
        let vote = |who: usize, b: &Bytes| store_vote(&root, key, format!("c{who}"), b.clone());
        for who in 0..VOTES_NEEDED - 1 {
            assert_eq!(vote(who, &body).await.status(), StatusCode::ACCEPTED);
        }
        assert!(
            !pending_path(&root, key).exists(),
            "four callers are not enough"
        );
        let _ = vote(VOTES_NEEDED - 1, &body).await;
        assert!(pending_path(&root, key).exists(), "kept once five agree");
        assert!(!checked_path(&root, key).exists(), "but not served");
        // Ten agree, but the kept copy is new: still not served.
        for who in VOTES_NEEDED..CHECK_VOTES {
            let _ = vote(who, &body).await;
        }
        assert!(!checked_path(&root, key).exists(), "too young to serve");
        age(&pending_path(&root, key), CHECK_AGE);
        let _ = vote(0, &body).await;
        assert_eq!(
            std::fs::read(checked_path(&root, key)).expect("served"),
            body.to_vec()
        );
        let _ = std::fs::remove_dir_all(&root);
    }

    #[tokio::test]
    async fn two_rival_callers_drop_a_kept_month() {
        let root = std::env::temp_dir().join(format!("patro-shared-r-{}", std::process::id()));
        let key = "surya.2083.8.n2770.e8533.x0.Asia_Kathmandu.m3";
        let forged = Bytes::from(month(29));
        let honest = Bytes::from(month(30));
        for who in 0..VOTES_NEEDED {
            let _ = store_vote(&root, key, format!("bad{who}"), forged.clone()).await;
        }
        assert!(pending_path(&root, key).exists());
        let _ = store_vote(&root, key, "phone1".into(), honest.clone()).await;
        assert!(pending_path(&root, key).exists(), "one rival is not enough");
        let _ = store_vote(&root, key, "phone2".into(), honest.clone()).await;
        assert!(!pending_path(&root, key).exists(), "two rivals drop it");
        // The forgers alone cannot bring it back while the rivals stand.
        for who in 0..CHECK_VOTES {
            let _ = store_vote(&root, key, format!("bad{who}"), forged.clone()).await;
        }
        assert!(!pending_path(&root, key).exists());
        assert!(!checked_path(&root, key).exists());
        let _ = std::fs::remove_dir_all(&root);
    }

    #[tokio::test]
    async fn bodies_per_key_are_capped() {
        let root = std::env::temp_dir().join(format!("patro-shared-b-{}", std::process::id()));
        let key = "surya.2083.8.n2770.e8534.x0.Asia_Kathmandu.m3";
        for n in 0..MAX_BODIES_PER_KEY + 5 {
            let mut v: Value = serde_json::from_slice(&month(29)).expect("json");
            v["calendar"][0]["tithi"] = Value::from(n);
            let b = Bytes::from(serde_json::to_vec(&v).expect("json"));
            let _ = store_vote(&root, key, format!("c{n}"), b).await;
        }
        let bodies = PENDING.lock().expect("lock")[key].votes.len();
        assert_eq!(bodies, MAX_BODIES_PER_KEY);
        let _ = std::fs::remove_dir_all(&root);
    }

    #[test]
    fn old_month_folder_becomes_pending() {
        let root = std::env::temp_dir().join(format!("patro-shared-m-{}", std::process::id()));
        std::fs::create_dir_all(root.join("month")).expect("dir");
        std::fs::write(root.join("month").join("k.json"), b"{}").expect("write");
        migrate(&root);
        assert!(root.join("pending").join("k.json").exists());
        assert!(!root.join("month").exists());
        let _ = std::fs::remove_dir_all(&root);
    }

    #[test]
    fn submissions_are_checked() {
        assert!(well_formed(&month(29), 2083, 8));
        assert!(!well_formed(&month(29), 2083, 9));
        assert!(!well_formed(&month(12), 2083, 8));
        assert!(!well_formed(b"nope", 2083, 8));
    }
}
