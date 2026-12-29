//! `GET /health` (the process answers) and `GET /ready` (it can serve everything it should).

use axum::{
    Json,
    extract::State,
    http::StatusCode,
    response::{IntoResponse, Response},
};
use serde::Serialize;
use serde_json::json;

use crate::state::AppState;

/// Same fields as the Python `/health` that both servers can answer.
/// (Python also reports its own cache counters, which have no Rust equivalent yet.)
#[derive(Debug, Serialize)]
pub struct Health {
    /// Always `"ok"` when the server answers.
    pub status: &'static str,
    /// Whether the city database is present.
    pub cities_db: bool,
}

/// Liveness and the presence of the reference data.
pub async fn health(State(state): State<AppState>) -> Json<Health> {
    Json(Health {
        status: "ok",
        cities_db: state.config.cities_db().is_file(),
    })
}

/// 200 when the city database is there and, when accounts are configured, their tables exist and
/// Postgres answers; 503 naming what is missing. Deploys wait for this, so a release that cannot
/// reach its database is rolled back instead of serving 500s. The watchdog keeps using `/health`:
/// restarting the server never fixes the database.
pub async fn ready(State(state): State<AppState>) -> Response {
    let cities_db = state.config.cities_db().is_file();
    let accounts = match &state.accounts {
        Some(acc) => Some(acc.ready().await),
        None => None,
    };
    let ok = cities_db && accounts != Some(false);
    let status = if ok {
        StatusCode::OK
    } else {
        StatusCode::SERVICE_UNAVAILABLE
    };
    let body = json!({
        "status": if ok { "ready" } else { "not ready" },
        "cities_db": cities_db,
        "accounts": accounts,
    });
    (status, [("cache-control", "no-store")], Json(body)).into_response()
}
