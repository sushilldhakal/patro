//! Computing requests run on the blocking pool, not on the async workers.
//!
//! The panchanga, gochar and kundali builders are CPU-bound for milliseconds to
//! seconds. Run on a Tokio worker they would stall every other request on that
//! worker (health checks, cache hits, slow clients). A request admitted by load
//! shedding (so at most `LOAD_SHED_MAX_SHARED + LOAD_SHED_MAX_PERSONAL` at once)
//! is driven to completion on a blocking thread instead; the pool's size is set in
//! `main.rs` (`PATRO_RS_BLOCKING_THREADS`) with room for a nested blocking task per
//! request.

use axum::{
    extract::Request,
    http::StatusCode,
    middleware::Next,
    response::{IntoResponse, Response},
};

use super::load_shed::{LanePermit, lane_for};

/// The CPU-pool layer.
pub(crate) async fn cpu_pool(request: Request, next: Next) -> Response {
    if lane_for(request.uri().path()).is_none() {
        return next.run(request).await;
    }
    let handle = tokio::runtime::Handle::current();
    // A blocking task runs to the end even when the client disconnects and this future is dropped,
    // so the lane slot goes with it: freed when the work is done, never while it still runs.
    let permit = request
        .extensions()
        .get::<LanePermit>()
        .and_then(LanePermit::take);
    match tokio::task::spawn_blocking(move || {
        let _permit = permit;
        handle.block_on(next.run(request))
    })
    .await
    {
        Ok(response) => response,
        Err(error) => {
            tracing::error!(%error, "request task failed");
            (StatusCode::INTERNAL_SERVER_ERROR, "internal error").into_response()
        }
    }
}

#[cfg(test)]
mod tests {
    use std::sync::{Arc, Mutex, mpsc};

    use axum::{Router, routing::get};
    use tokio::{io::AsyncWriteExt, sync::Semaphore};

    use super::*;

    /// A client that disconnects mid-computation must not free its lane slot while the work runs.
    #[tokio::test(flavor = "multi_thread", worker_threads = 2)]
    async fn the_slot_stays_held_until_the_work_ends() {
        let lane = Arc::new(Semaphore::new(1));
        let (release, wait) = mpsc::channel::<()>();
        let wait = Arc::new(Mutex::new(wait));
        let (started_tx, started) = tokio::sync::oneshot::channel::<()>();
        let started_tx = Arc::new(Mutex::new(Some(started_tx)));
        let slow = get(move || {
            let (wait, started_tx) = (Arc::clone(&wait), Arc::clone(&started_tx));
            async move {
                if let Some(tx) = started_tx.lock().expect("lock").take() {
                    let _ = tx.send(());
                }
                // Synchronous work that never yields, as the solvers do.
                let _ = wait.lock().expect("lock").recv();
                "done"
            }
        });
        let held = Arc::clone(&lane);
        let app = Router::new()
            .route("/v1/slow", slow)
            .layer(axum::middleware::from_fn(cpu_pool))
            .layer(axum::middleware::from_fn(
                move |mut req: Request, next: Next| {
                    let held = Arc::clone(&held);
                    async move {
                        let permit = held.acquire_owned().await.expect("permit");
                        req.extensions_mut().insert(LanePermit::for_test(permit));
                        next.run(req).await
                    }
                },
            ));
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0")
            .await
            .expect("bind");
        let addr = listener.local_addr().expect("addr");
        tokio::spawn(async move { axum::serve(listener, app).await });

        let mut client = tokio::net::TcpStream::connect(addr).await.expect("connect");
        client
            .write_all(b"GET /v1/slow HTTP/1.1\r\nhost: x\r\n\r\n")
            .await
            .expect("write");
        started.await.expect("work started");
        drop(client);
        tokio::time::sleep(std::time::Duration::from_millis(200)).await;
        assert_eq!(
            lane.available_permits(),
            0,
            "slot freed while work still runs"
        );
        release.send(()).expect("release");
        for _ in 0..50 {
            if lane.available_permits() == 1 {
                return;
            }
            tokio::time::sleep(std::time::Duration::from_millis(20)).await;
        }
        panic!("slot never freed after the work ended");
    }
}
