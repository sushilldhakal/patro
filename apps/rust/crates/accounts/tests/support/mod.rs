//! A scratch Postgres for the account tests: `PATRO_RS_TEST_DATABASE_URL` naming a database whose name
//! ends in `_test` (it is wiped). Without it a test says so and passes.

use accounts::Accounts;

/// The wiped scratch database, or `None` (skipped) when none is configured.
pub(crate) async fn scratch() -> Option<Accounts> {
    let Ok(url) = std::env::var("PATRO_RS_TEST_DATABASE_URL") else {
        // CI sets PATRO_RS_REQUIRE_TEST_DATABASE: there a missing database fails instead of skipping.
        assert!(
            std::env::var_os("PATRO_RS_REQUIRE_TEST_DATABASE").is_none(),
            "PATRO_RS_TEST_DATABASE_URL is required here"
        );
        eprintln!("PATRO_RS_TEST_DATABASE_URL unset: account test skipped");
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
