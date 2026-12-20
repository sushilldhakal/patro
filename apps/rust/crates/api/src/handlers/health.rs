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

/// How long one database check answers `/ready`: anyone may call it, and each call must not be a Postgres query.
const READY_FOR: std::time::Duration = std::time::Duration::from_secs(5);

static LAST: std::sync::Mutex<Option<(std::time::Instant, bool)>> = std::sync::Mutex::new(None);

/// The account layer's readiness, checked at most once per [`READY_FOR`].
async fn accounts_ready(acc: &accounts::Accounts) -> bool {
    let recent = *LAST
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    if let Some((at, ok)) = recent
        && at.elapsed() < READY_FOR
    {
        return ok;
    }
    let ok = acc.ready().await;
    *LAST
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner) = Some((std::time::Instant::now(), ok));
    ok
}

/// 200 when the city database is there and, when accounts are configured, their tables exist and
/// Postgres answers; 503 naming what is missing. Deploys wait for this, so a release that cannot
/// reach its database is rolled back instead of serving 500s. The watchdog keeps using `/health`:
/// restarting the server never fixes the database.
pub async fn ready(State(state): State<AppState>) -> Response {
    let cities_db = state.config.cities_db().is_file();
    let accounts = match &state.accounts {
        Some(acc) => Some(accounts_ready(acc).await),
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

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn ready_checks_the_database_at_most_every_few_seconds() {
        // Never initialised: a real check answers false.
        let acc = accounts::Accounts::new(accounts::AccountConfig::with_url(
            "postgresql://nobody@127.0.0.1:1/never_test",
        ))
        .expect("pool");
        *LAST.lock().expect("lock") = Some((std::time::Instant::now(), true));
        assert!(
            accounts_ready(&acc).await,
            "inside the window the last answer stands"
        );
        *LAST.lock().expect("lock") = Some((
            std::time::Instant::now()
                .checked_sub(READY_FOR)
                .expect("uptime"),
            true,
        ));
        assert!(
            !accounts_ready(&acc).await,
            "after it the database is asked again"
        );
    }
}
