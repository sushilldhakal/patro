//! Facebook identity: the Facebook user id is the identity, the email it reports is never proof.
//!
//! Needs a scratch Postgres: `PATRO_RS_TEST_DATABASE_URL` naming a database whose name ends in
//! `_test` (it is wiped). Without it the test says so and passes.

use accounts::{AccountError, Accounts, accounts::FACEBOOK_EMAIL_TAKEN};

async fn scratch() -> Option<Accounts> {
    let Ok(url) = std::env::var("PATRO_RS_TEST_DATABASE_URL") else {
        eprintln!("PATRO_RS_TEST_DATABASE_URL unset: Facebook identity tests skipped");
        return None;
    };
    assert!(
        url.rsplit('/')
            .next()
            .is_some_and(|db| db.ends_with("_test")),
        "PATRO_RS_TEST_DATABASE_URL must name a *_test database"
    );
    let mut cfg = accounts::AccountConfig::with_url(&url);
    cfg.jwt_secret = "facebook-test-secret".into();
    cfg.facebook = None;
    cfg.smtp = None;
    let (client, conn) = tokio_postgres::connect(&cfg.database_url, tokio_postgres::NoTls)
        .await
        .expect("scratch database reachable");
    tokio::spawn(conn);
    client
        .batch_execute("DROP SCHEMA public CASCADE; CREATE SCHEMA public;")
        .await
        .expect("wipe scratch schema");
    let layer = Accounts::new(cfg).expect("pool");
    layer.init().await.expect("schema");
    Some(layer)
}

fn taken(r: Result<accounts::accounts::IssuedTokens, AccountError>) -> bool {
    matches!(r, Err(AccountError::Conflict(m)) if m == FACEBOOK_EMAIL_TAKEN)
}

// One test: the scenarios share the scratch database, so they run in order.
#[tokio::test]
async fn facebook_identity() {
    let Some(acc) = scratch().await else { return };

    // A new Facebook user gets an account; the same Facebook id signs back in to it.
    let first = acc
        .sign_in_facebook("fb-new", "new@example.com")
        .await
        .expect("new");
    let again = acc
        .sign_in_facebook("fb-new", "new@example.com")
        .await
        .expect("again");
    let a = acc
        .current_user(&first.access_token)
        .await
        .ok()
        .expect("user");
    let b = acc
        .current_user(&again.access_token)
        .await
        .ok()
        .expect("user");
    assert_eq!(a.id, b.id);
    assert!(!a.is_verified, "Facebook never vouches for the email");

    // Pre-account hijack, claimed by Google: the attacker's link and sessions are gone.
    let att = acc
        .sign_in_facebook("fb-attacker", "victim@example.com")
        .await
        .expect("attacker");
    acc.sign_in_verified_email("victim@example.com")
        .await
        .expect("victim via Google");
    assert!(
        acc.refresh_session(&att.refresh_token).await.is_err(),
        "attacker session ended"
    );
    assert!(taken(
        acc.sign_in_facebook("fb-attacker", "victim@example.com")
            .await
    ));

    // The same, claimed by verifying the address from the inbox.
    let att = acc
        .sign_in_facebook("fb-attacker-2", "victim2@example.com")
        .await
        .expect("attacker");
    let user = acc
        .current_user(&att.access_token)
        .await
        .ok()
        .expect("user");
    let link = acc
        .resend_verification(&user)
        .await
        .expect("db")
        .expect("unverified");
    acc.verify_email(&link.token).await.expect("verify");
    assert!(taken(
        acc.sign_in_facebook("fb-attacker-2", "victim2@example.com")
            .await
    ));

    // The same, claimed by a password reset from the inbox.
    acc.sign_in_facebook("fb-attacker-3", "victim3@example.com")
        .await
        .expect("attacker");
    let link = acc
        .request_password_reset("victim3@example.com")
        .await
        .expect("db")
        .expect("active");
    acc.reset_password(&link.token, "victim's own password")
        .await
        .expect("reset");
    assert!(taken(
        acc.sign_in_facebook("fb-attacker-3", "victim3@example.com")
            .await
    ));
    acc.sign_in("victim3@example.com", "victim's own password")
        .await
        .expect("victim signs in");

    // A legacy Facebook-only account (no Facebook id stored) is refused, and its way back in is
    // the set-password link the route mails to its address.
    acc.sign_in_verified_email("legacy@example.com")
        .await
        .expect("legacy account");
    assert!(taken(
        acc.sign_in_facebook("fb-legacy", "legacy@example.com")
            .await
    ));
    let link = acc
        .request_password_reset("legacy@example.com")
        .await
        .expect("db")
        .expect("active");
    acc.reset_password(&link.token, "a new password")
        .await
        .expect("reset");
    acc.sign_in("legacy@example.com", "a new password")
        .await
        .expect("legacy back in");
}
