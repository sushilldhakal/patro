//! The calculation headers: every response says which siddhanta computed it.
//!
//! Handlers stamp `x-siddhanta` / `x-ayanamsha` as the Surya Siddhanta; a request that
//! asked for `siddhanta=drik` and was answered (not refused) gets drik and its ayanamsha
//! (`ayanamsha=`, Lahiri without one) instead.

use axum::{
    extract::Request,
    http::{HeaderValue, StatusCode},
    middleware::Next,
    response::Response,
};
use ephdata::ayanamsha::Ayanamsha;

/// The query's last value for `key`.
fn param<'q>(query: Option<&'q str>, key: &str) -> Option<&'q str> {
    query?
        .split('&')
        .filter_map(|pair| pair.split_once('='))
        .rfind(|(k, _)| *k == key)
        .map(|(_, v)| v)
}

fn asks_for_drik(query: Option<&str>) -> bool {
    param(query, "siddhanta").is_some_and(|v| v.trim().eq_ignore_ascii_case("drik"))
}

/// Rewrites the siddhanta headers of a successful drik response.
pub(super) async fn siddhanta_headers(request: Request, next: Next) -> Response {
    let query = request.uri().query();
    // An unknown ayanamsha was refused with a 400, so only a known one reaches the stamp.
    let mode = asks_for_drik(query)
        .then(|| Ayanamsha::parse(param(query, "ayanamsha").unwrap_or_default()))
        .flatten();
    let mut response = next.run(request).await;
    if let Some(mode) = mode
        && response.status() != StatusCode::NOT_IMPLEMENTED
        && response.status().as_u16() < 400
    {
        let headers = response.headers_mut();
        headers.insert("x-siddhanta", HeaderValue::from_static("drik"));
        headers.insert("x-ayanamsha", HeaderValue::from_static(mode.name()));
    }
    response
}
