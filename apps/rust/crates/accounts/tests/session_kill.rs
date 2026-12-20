//! Ending sessions: two refreshes racing on one token, a token from the same second as a password reset,
//! and the calendar feed's secret URL when every session ends.
//!
//! Needs a scratch Postgres: `PATRO_RS_TEST_DATABASE_URL` naming a database whose name ends in
//! `_test` (it is wiped). Without it the test says so and passes.

#[path = "support/signed_up.rs"]
mod signed_up;
mod support;

use accounts::events::FeedToken;
use support::scratch;

/// The scratch accounts' JWT secret (support/mod.rs).
const SECRET: &str = "facebook-test-secret";

fn now() -> i64 {
    jiff::Timestamp::now().as_second()
}

// One test: the scenarios share the scratch database, so they run in order.
#[tokio::test]
async fn session_kill() {
    let Some(acc) = scratch().await else { return };
    let first = signed_up::signed_up(&acc, "kill@example.com", "password-1").await;

    // Two refreshes racing on one token: the loser is refused, or (the lost-reply grace) it gets the
    // session and the winner's successor is retired. Either way one sign-in chain stays alive.
    let (a, b) = tokio::join!(
        acc.refresh_session(&first.refresh_token),
        acc.refresh_session(&first.refresh_token)
    );
    let mut alive = 0;
    for t in [a, b].into_iter().flatten() {
        alive += usize::from(acc.refresh_session(&t.refresh_token).await.is_ok());
    }
    assert_eq!(alive, 1, "one live chain");

    // The feed link works until every session ends.
    let user = acc.current_user(&first.access_token).await.expect("user");
    let feed = acc
        .feed_token(&user.id, FeedToken::Current)
        .await
        .expect("feed");
    assert_eq!(
        acc.feed_owner(&feed).await.expect("db"),
        Some(user.id.clone())
    );

    // A token minted in the same whole second as the reset (iat has no fraction) dies with it.
    let stolen = acc
        .sign_in("kill@example.com", "password-1")
        .await
        .expect("sign in");
    let claims =
        accounts::credentials::access_claims(SECRET, &stolen.access_token, now()).expect("claims");
    let link = acc
        .request_password_reset("kill@example.com")
        .await
        .expect("db")
        .expect("link");
    acc.reset_password(&link.token, "password-2")
        .await
        .expect("reset");
    let fresh = acc
        .sign_in("kill@example.com", "password-2")
        .await
        .expect("sign in");
    let after = acc
        .current_user(&fresh.access_token)
        .await
        .expect("a session after the reset counts")
        .sessions_valid_after
        .expect("cut-off");
    // The whole second the sessions ended in (the cut-off is that second's end, or inside it).
    let ended = (after.as_nanosecond() - 1).div_euclid(1_000_000_000);
    let ended = i64::try_from(ended).expect("second");
    let token = accounts::credentials::create_access_token(
        SECRET,
        &user.id,
        "kill@example.com",
        ended,
        15,
        claims.sid.as_deref().expect("sid"),
        ended,
    );
    assert!(
        acc.current_user(&token).await.is_err(),
        "a token from the reset's own second is dead"
    );
    assert!(
        acc.current_user(&stolen.access_token).await.is_err(),
        "older token dead"
    );
    assert!(acc.refresh_session(&stolen.refresh_token).await.is_err());
    assert_eq!(
        acc.feed_owner(&feed).await.expect("db"),
        None,
        "old feed link dead"
    );

    // Signing in right after the reset works at once, and the feed gets a new link.
    let fresh = acc
        .sign_in("kill@example.com", "password-2")
        .await
        .expect("sign in");
    assert!(
        acc.current_user(&fresh.access_token).await.is_ok(),
        "a session after the reset counts"
    );
    let again = acc
        .feed_token(&user.id, FeedToken::Current)
        .await
        .expect("feed");
    assert_ne!(again, feed);
}
