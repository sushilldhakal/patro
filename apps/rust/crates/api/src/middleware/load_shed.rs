//! Bounded computing work: a fast 503 instead of a long queue
//! (`app/load_shed_middleware.py`).
//!
//! Two lanes cap the requests that compute at once: `personal` (answers unique to
//! one person: kundali, personal rashifal, sait personalize, vastu sketch) and
//! `shared` (every other public data route), so a rush of first-time kundali opens
//! never starves the calendar. A request waits up to `LOAD_SHED_QUEUE_S` seconds
//! for a slot, then gets 503 with `Retry-After`. The phone falls back to its
//! offline copy and retries. Health is never shed.
//!
//! Python's limits are per worker process; the Rust server is one process, so set
//! `LOAD_SHED_MAX_SHARED` / `LOAD_SHED_MAX_PERSONAL` to the whole server's budget.

use std::{
    sync::{Arc, Mutex, OnceLock},
    time::Duration,
};

use axum::{
    body::Body,
    extract::Request,
    http::{HeaderValue, StatusCode, header},
    middleware::Next,
    response::{IntoResponse, Response},
};
use tokio::sync::{OwnedSemaphorePermit, Semaphore};

/// `PERSONAL_MARKERS`.
const PERSONAL_MARKERS: [&str; 10] = [
    "/kundali/detail",
    "/kundali/report",
    "/kundali/vimshottari",
    "/kundali/dasha/expand",
    "/kundali/milan",
    "/shadbala",
    "/panchanga/rashifal/personal",
    "/panchanga/rashifal/janma",
    "/nepal/sait/",
    "/vastu/sketch",
];

/// `_NEVER_SHED`.
const NEVER_SHED: [&str; 7] = [
    "/health",
    "/analytics/",
    "/admin/",
    "/auth",
    "/profiles",
    "/events",
    "/devices",
];

/// A load-shedding lane.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Lane {
    Shared,
    Personal,
}

impl Lane {
    const fn name(self) -> &'static str {
        match self {
            Self::Shared => "shared",
            Self::Personal => "personal",
        }
    }
}

/// `lane_for`: the lane a path computes in, or `None` when it is never shed.
pub(crate) fn lane_for(path: &str) -> Option<Lane> {
    // Account routes are never shed, except the one that computes a day of panchanga per profile.
    if path.starts_with("/profiles/") && path.ends_with("/daily-guidance") {
        return Some(Lane::Personal);
    }
    // The share page computes the day's panchanga for its preview, like any /v1 day route.
    if path == "/share/panchanga" {
        return Some(Lane::Shared);
    }
    if NEVER_SHED.iter().any(|m| path.contains(m)) {
        return None;
    }
    if !path.contains("/v1/") && !path.ends_with("/og-image") {
        return None;
    }
    for marker in PERSONAL_MARKERS {
        if path.contains(marker) {
            if marker == "/nepal/sait/" && !path.ends_with("/personalize") {
                break;
            }
            return Some(Lane::Personal);
        }
    }
    Some(Lane::Shared)
}

fn env_or<T: std::str::FromStr>(name: &str, default: T) -> T {
    std::env::var(name)
        .ok()
        .and_then(|v| v.trim().parse().ok())
        .unwrap_or(default)
}

struct Limits {
    enabled: bool,
    queue: Duration,
    shared: Arc<Semaphore>,
    personal: Arc<Semaphore>,
}

/// The lane slot a request holds, carried in its extensions so the CPU-pool layer can move it into
/// the blocking task: the slot is then freed when the work ends, not when the client goes away.
#[derive(Clone)]
pub(crate) struct LanePermit(Arc<Mutex<Option<OwnedSemaphorePermit>>>);

impl LanePermit {
    /// Takes the slot out (once); dropping what is returned frees it.
    pub(crate) fn take(&self) -> Option<OwnedSemaphorePermit> {
        self.0.lock().ok().and_then(|mut p| p.take())
    }

    #[cfg(test)]
    pub(crate) fn for_test(permit: OwnedSemaphorePermit) -> Self {
        Self(Arc::new(Mutex::new(Some(permit))))
    }
}

fn limits() -> &'static Limits {
    static LIMITS: OnceLock<Limits> = OnceLock::new();
    LIMITS.get_or_init(|| Limits {
        enabled: std::env::var("LOAD_SHED").map_or(true, |v| {
            !matches!(
                v.trim().to_lowercase().as_str(),
                "0" | "false" | "no" | "off"
            )
        }),
        queue: Duration::from_secs_f64(env_or("LOAD_SHED_QUEUE_S", 4.0_f64).max(0.0)),
        shared: Arc::new(Semaphore::new(
            env_or("LOAD_SHED_MAX_SHARED", 24_usize).max(1),
        )),
        personal: Arc::new(Semaphore::new(
            env_or("LOAD_SHED_MAX_PERSONAL", 6_usize).max(1),
        )),
    })
}

/// Uncached requests one address may compute in ten minutes. Generous: carriers put many phones behind one address.
fn budget(lane: Lane) -> u32 {
    static BUDGETS: OnceLock<(u32, u32)> = OnceLock::new();
    let (shared, personal) = *BUDGETS.get_or_init(|| {
        (
            env_or("COMPUTE_BUDGET_SHARED", 1200_u32).max(1),
            env_or("COMPUTE_BUDGET_PERSONAL", 200_u32).max(1),
        )
    });
    match lane {
        Lane::Shared => shared,
        Lane::Personal => personal,
    }
}

/// Counts one uncached request of the caller's address in `lane`: false once over the budget.
fn within_budget(lane: Lane, headers: &axum::http::HeaderMap) -> bool {
    let ip = crate::limit::address(headers, None);
    crate::limit::allow(
        &format!("compute:{}:{ip}", lane.name()),
        budget(lane),
        crate::limit::TEN_MINUTES,
    )
}

/// 429 once an address has spent its compute budget.
fn over_budget() -> Response {
    let mut response = (
        StatusCode::TOO_MANY_REQUESTS,
        Body::from(r#"{"detail": "Too many requests"}"#),
    )
        .into_response();
    let headers = response.headers_mut();
    headers.insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/json"),
    );
    headers.insert(header::RETRY_AFTER, HeaderValue::from_static("60"));
    headers.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    headers.insert("cdn-cache-control", HeaderValue::from_static("no-store"));
    response
}

/// `_busy`: Python's `json.dumps` body and headers.
fn busy(lane: Lane) -> Response {
    let body = format!(
        r#"{{"detail": "Server busy, please retry shortly.", "lane": "{}"}}"#,
        lane.name()
    );
    let mut response = (StatusCode::SERVICE_UNAVAILABLE, Body::from(body)).into_response();
    let headers = response.headers_mut();
    headers.insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/json"),
    );
    headers.insert(header::RETRY_AFTER, HeaderValue::from_static("2"));
    headers.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    headers.insert("cdn-cache-control", HeaderValue::from_static("no-store"));
    response
}

/// The load-shedding layer.
pub(crate) async fn load_shed(mut request: Request, next: Next) -> Response {
    let limits = limits();
    let lane = if limits.enabled {
        lane_for(request.uri().path())
    } else {
        None
    };
    let Some(lane) = lane else {
        return next.run(request).await;
    };
    // Only uncached work gets here (the response cache is outside): each address has a budget of it, so one
    // client cannot keep a lane full with unique parameters.
    if !within_budget(lane, request.headers()) {
        tracing::warn!(
            lane = lane.name(),
            "compute budget spent for an address, 429"
        );
        return over_budget();
    }
    let semaphore = match lane {
        Lane::Shared => &limits.shared,
        Lane::Personal => &limits.personal,
    };
    let Ok(Ok(permit)) =
        tokio::time::timeout(limits.queue, Arc::clone(semaphore).acquire_owned()).await
    else {
        tracing::warn!(
            lane = lane.name(),
            path = request.uri().path(),
            "load shed: lane full, 503"
        );
        return busy(lane);
    };
    // The CPU-pool layer takes it into the blocking task; if nothing does, it drops with the request.
    request
        .extensions_mut()
        .insert(LanePermit(Arc::new(Mutex::new(Some(permit)))));
    next.run(request).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn each_address_has_a_compute_budget() {
        let mut h = axum::http::HeaderMap::new();
        h.insert("cf-connecting-ip", "192.0.2.77".parse().expect("header"));
        let n = budget(Lane::Personal);
        assert!((0..n).all(|_| within_budget(Lane::Personal, &h)));
        assert!(!within_budget(Lane::Personal, &h), "over the budget");
        assert!(within_budget(Lane::Shared, &h), "lanes count apart");
        h.insert("cf-connecting-ip", "192.0.2.78".parse().expect("header"));
        assert!(within_budget(Lane::Personal, &h), "addresses count apart");
    }

    #[test]
    fn lanes_follow_python() {
        assert_eq!(lane_for("/health"), None);
        assert_eq!(lane_for("/v1/panchanga/2083/7"), Some(Lane::Shared));
        assert_eq!(lane_for("/v1/kundali/detail"), Some(Lane::Personal));
        assert_eq!(lane_for("/v1/nepal/sait/2083/vivah"), Some(Lane::Shared));
        assert_eq!(
            lane_for("/v1/nepal/sait/2083/vivah/personalize"),
            Some(Lane::Personal)
        );
        assert_eq!(lane_for("/share/og-image"), Some(Lane::Shared));
        assert_eq!(lane_for("/share/panchanga"), Some(Lane::Shared));
        assert_eq!(
            lane_for("/profiles/7f3a/daily-guidance"),
            Some(Lane::Personal)
        );
        assert_eq!(lane_for("/profiles/7f3a"), None);
        assert_eq!(lane_for("/profiles/sky-favourites"), None);
    }
}
