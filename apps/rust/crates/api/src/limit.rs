//! Per-process attempt limits for routes that cost a bcrypt or send mail.
//!
//! In memory: one server process answers the API, and a restart resetting the
//! counts is harmless. Without these, one script could keep both cores hashing
//! passwords or mail any address over and over.
#![expect(
    clippy::result_large_err,
    reason = "a rejected request is answered with its axum Response, built once"
)]

use std::{
    collections::HashMap,
    net::SocketAddr,
    sync::{LazyLock, Mutex, PoisonError},
    time::{Duration, Instant},
};

use accounts::AccountError;
use axum::{http::HeaderMap, response::Response};

use crate::handlers::account::error;

/// Ten minutes.
pub(crate) const TEN_MINUTES: Duration = Duration::from_secs(600);
/// One hour, the longest window.
pub(crate) const HOUR: Duration = Duration::from_secs(3600);

struct Counts {
    by_key: HashMap<String, (Instant, u32)>,
    pruned: Instant,
}

static COUNTS: LazyLock<Mutex<Counts>> = LazyLock::new(|| {
    Mutex::new(Counts {
        by_key: HashMap::new(),
        pruned: Instant::now(),
    })
});

/// Counts one attempt under `key`: false once more than `limit` fall in the current `window`.
pub(crate) fn allow(key: &str, limit: u32, window: Duration) -> bool {
    let now = Instant::now();
    let mut counts = COUNTS.lock().unwrap_or_else(PoisonError::into_inner);
    if now.duration_since(counts.pruned) >= TEN_MINUTES {
        counts
            .by_key
            .retain(|_, (start, _)| now.duration_since(*start) < HOUR);
        counts.pruned = now;
    }
    let (start, n) = counts.by_key.entry(key.to_owned()).or_insert((now, 0));
    if now.duration_since(*start) >= window {
        (*start, *n) = (now, 0);
    }
    *n = n.saturating_add(1);
    *n <= limit
}

/// 429 unless both the caller's address and (when given) the email are under their limits for `route`.
///
/// The address is checked first, so one address cannot fill the table with email keys.
pub(crate) fn check(
    route: &str,
    headers: &HeaderMap,
    per_address: u32,
    email: Option<(&str, u32)>,
    window: Duration,
) -> Result<(), Response> {
    let ok = allow(
        &format!("{route}:ip:{}", address(headers, None)),
        per_address,
        window,
    ) && email.is_none_or(|(email, limit)| {
        allow(
            &format!("{route}:email:{}", email.trim().to_lowercase()),
            limit,
            window,
        )
    });
    if ok {
        Ok(())
    } else {
        Err(error(&AccountError::TooManyRequests))
    }
}

/// The caller's address, for counting only (never stored).
///
/// Production nginx sets `CF-Connecting-IP` from its own `$remote_addr` (Cloudflare's real-IP module resolved), and
/// the server listens on loopback only, so the header cannot be forged from outside. Of `X-Forwarded-For` the
/// last entry counts: nginx appends its own peer there, and every earlier entry is whatever the client sent.
pub(crate) fn address(headers: &HeaderMap, peer: Option<SocketAddr>) -> String {
    let get = |name: &str| {
        headers
            .get(name)
            .and_then(|v| v.to_str().ok())
            .map(str::to_owned)
    };
    get("cf-connecting-ip")
        .filter(|v| !v.is_empty())
        .or_else(|| {
            get("x-forwarded-for")
                .map(|v| v.rsplit(',').next().unwrap_or_default().trim().to_owned())
                .filter(|v| !v.is_empty())
        })
        .or_else(|| peer.map(|p| p.ip().to_string()))
        .unwrap_or_else(|| "unknown".to_owned())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_client_written_forwarded_entry_is_never_the_address() {
        let mut h = HeaderMap::new();
        h.insert(
            "x-forwarded-for",
            "6.6.6.6, 203.0.113.9".parse().expect("header"),
        );
        assert_eq!(
            address(&h, None),
            "203.0.113.9",
            "nginx's own entry is the last"
        );
        h.insert("cf-connecting-ip", "198.51.100.1".parse().expect("header"));
        assert_eq!(address(&h, None), "198.51.100.1");
    }

    #[test]
    fn limit_holds_per_key_and_window() {
        let window = Duration::from_millis(50);
        assert!(allow("t:a", 2, window));
        assert!(allow("t:a", 2, window));
        assert!(!allow("t:a", 2, window));
        assert!(allow("t:b", 2, window), "keys count apart");
        std::thread::sleep(Duration::from_millis(60));
        assert!(allow("t:a", 2, window), "a new window starts over");
    }
}
