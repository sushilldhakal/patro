//! `_guard_private_cache`: any path containing `/auth`, `/profiles` or `/banshabali`, and every other personal
//! route (events and the calendar feed, places, playlists, watchlist, devices, reminders, family media, admin,
//! analytics, feedback, card sync), is kept out of shared caches whatever the route or status: `private, no-store`
//! (and the CDN directive too). A route that already chose a `private` lifetime of its own (the calendar feed
//! apps poll, family photos) keeps it; only the CDN is told not to store.

use axum::{
    extract::Request,
    http::{HeaderValue, header},
    middleware::Next,
    response::Response,
};

/// Python's markers, matched anywhere in the path.
const MARKERS: [&str; 3] = ["/auth", "/profiles", "/banshabali"];

/// Every other personal route, by prefix.
const PREFIXES: [&str; 12] = [
    "/events",
    "/calendar/",
    "/places",
    "/playlists",
    "/watchlist",
    "/devices",
    "/reminders",
    "/family-media/",
    "/v1/admin/",
    "/v1/analytics/",
    "/v1/feedback",
    "/v1/card/",
];

fn is_private(path: &str) -> bool {
    MARKERS.iter().any(|m| path.contains(m)) || PREFIXES.iter().any(|p| path.starts_with(p))
}

/// Sets the private directives on matching paths.
pub(crate) async fn private_cache(request: Request, next: Next) -> Response {
    let private = is_private(request.uri().path());
    let mut response = next.run(request).await;
    if private {
        let h = response.headers_mut();
        let own_private = h
            .get(header::CACHE_CONTROL)
            .and_then(|v| v.to_str().ok())
            .is_some_and(|v| v.starts_with("private") && !v.contains("public"));
        if !own_private {
            h.insert(
                header::CACHE_CONTROL,
                HeaderValue::from_static("private, no-store"),
            );
        }
        h.insert(
            "cdn-cache-control",
            HeaderValue::from_static("private, no-store"),
        );
    }
    response
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_personal_route_is_private() {
        for path in [
            "/auth/login",
            "/profiles/1",
            "/banshabali/t/people",
            "/events",
            "/events/feed",
            "/calendar/abc.ics",
            "/places",
            "/playlists",
            "/watchlist",
            "/devices/1",
            "/reminders",
            "/family-media/m1",
            "/v1/admin/analytics/installs/live",
            "/v1/analytics/install/ping",
            "/v1/feedback",
            "/v1/card/sync",
        ] {
            assert!(is_private(path), "{path}");
        }
        for path in [
            "/v1/panchanga/2083/7",
            "/v1/shared/month/x",
            "/health",
            "/v1/news/feed",
            "/meta/provenance",
        ] {
            assert!(!is_private(path), "{path}");
        }
    }
}
