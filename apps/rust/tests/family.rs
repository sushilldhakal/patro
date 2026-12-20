//! Banshabali over HTTP: who may see and change a family tree.
//!
//! Needs a scratch Postgres: `PATRO_RS_TEST_DATABASE_URL` naming a database whose name ends in
//! `_test` (it is wiped). Without it the test says so and passes.

use api::AppState;
use axum::{
    Router,
    body::Body,
    http::{Method, Request, StatusCode},
};
use common::AppConfig;
use serde_json::{Value, json};
use tower::ServiceExt;

async fn app() -> Option<Router> {
    let Ok(url) = std::env::var("PATRO_RS_TEST_DATABASE_URL") else {
        // CI sets PATRO_RS_REQUIRE_TEST_DATABASE: there a missing database fails instead of skipping.
        assert!(
            std::env::var_os("PATRO_RS_REQUIRE_TEST_DATABASE").is_none(),
            "PATRO_RS_TEST_DATABASE_URL is required here"
        );
        return None;
    };
    assert!(
        url.rsplit('/')
            .next()
            .is_some_and(|db| db.ends_with("_test")),
        "PATRO_RS_TEST_DATABASE_URL must name a *_test database"
    );
    let mut cfg = accounts::AccountConfig::with_url(&url);
    cfg.jwt_secret = "family-secret".into();
    cfg.smtp = None;
    let (client, conn) = tokio_postgres::connect(&cfg.database_url, tokio_postgres::NoTls)
        .await
        .expect("scratch database reachable");
    tokio::spawn(conn);
    client
        .batch_execute("DROP SCHEMA public CASCADE; CREATE SCHEMA public;")
        .await
        .expect("wipe scratch schema");
    let layer = accounts::Accounts::new(cfg)
        .expect("pool")
        .with_outbox(std::sync::Arc::clone(&OUTBOX));
    layer.init().await.expect("schema");
    layer.init().await.expect("schema is safe to run again");
    let config = AppConfig {
        host: "127.0.0.1".into(),
        port: 0,
        data_dir: concat!(env!("CARGO_MANIFEST_DIR"), "/../api/data").into(),
        request_timeout_secs: 120,
        log_filter: "warn".into(),
    };
    Some(api::router(AppState::new(config).with_accounts(layer)))
}

/// The mails the account layer would send: sign-up links are read from here.
static OUTBOX: std::sync::LazyLock<accounts::Outbox> =
    std::sync::LazyLock::new(accounts::Outbox::default);

struct Client {
    app: Router,
    token: String,
}

impl Client {
    async fn signed_up(app: &Router, email: &str) -> Self {
        let mut c = Self {
            app: app.clone(),
            token: String::new(),
        };
        let (status, body) = c
            .call(
                Method::POST,
                "/auth/signup",
                json!({"email": email, "password": "correct-horse-9"}),
            )
            .await;
        assert_eq!(status, StatusCode::ACCEPTED, "sign-up: {body}");
        // The account is made when the emailed link is opened.
        let link = OUTBOX
            .lock()
            .expect("outbox")
            .iter()
            .rev()
            .find(|m| m["kind"] == "verify" && m["to"] == email)
            .and_then(|m| m["token"].as_str().map(str::to_owned))
            .expect("a sign-up link");
        let (status, body) = c
            .call(Method::POST, "/auth/verify-email", json!({ "token": link }))
            .await;
        assert_eq!(status, StatusCode::OK, "verify: {body}");
        let (status, body) = c
            .call(
                Method::POST,
                "/auth/login",
                json!({"email": email, "password": "correct-horse-9"}),
            )
            .await;
        assert_eq!(status, StatusCode::OK, "login: {body}");
        c.token = body["access_token"].as_str().expect("token").to_owned();
        c
    }

    async fn call(&self, method: Method, path: &str, body: Value) -> (StatusCode, Value) {
        let mut request = Request::builder()
            .method(method)
            .uri(path)
            .header("content-type", "application/json");
        if !self.token.is_empty() {
            request = request.header("authorization", format!("Bearer {}", self.token));
        }
        let body = if body.is_null() {
            Body::empty()
        } else {
            Body::from(body.to_string())
        };
        let response = self
            .app
            .clone()
            .oneshot(request.body(body).expect("request"))
            .await
            .expect("response");
        let status = response.status();
        if path.contains("/banshabali") {
            assert_eq!(
                response
                    .headers()
                    .get("cache-control")
                    .map(|v| v.to_str().expect("ascii")),
                Some("private, no-store"),
                "family data is never cached: {path}"
            );
        }
        let bytes = axum::body::to_bytes(response.into_body(), 10_000_000)
            .await
            .expect("body");
        (
            status,
            serde_json::from_slice(&bytes).unwrap_or(Value::Null),
        )
    }

    async fn get(&self, path: &str) -> Value {
        let (status, body) = self.call(Method::GET, path, Value::Null).await;
        assert_eq!(status, StatusCode::OK, "GET {path}: {body}");
        body
    }

    async fn post(&self, path: &str, body: Value) -> Value {
        let (status, out) = self.call(Method::POST, path, body).await;
        assert!(status.is_success(), "POST {path}: {status} {out}");
        out
    }

    /// Adds someone; returns their id.
    async fn add(&self, tree: &str, relation: &str, anchor: Option<&str>, facts: Value) -> String {
        let op = json!({"kind": "add", "relation": relation, "anchor": anchor, "facts": facts});
        let out = self
            .post(&format!("/banshabali/{tree}/changes"), json!({"op": op}))
            .await;
        out["person"].as_str().expect("person").to_owned()
    }
}

fn person<'a>(tree: &'a Value, id: &str) -> Option<&'a Value> {
    tree["people"]
        .as_array()
        .expect("people")
        .iter()
        .find(|p| p["id"] == id)
}

#[tokio::test]
#[expect(
    clippy::too_many_lines,
    reason = "one family's story, each step on the state the last one left"
)]
async fn families_share_a_tree_safely() {
    let Some(app) = app().await else {
        eprintln!("skipped: PATRO_RS_TEST_DATABASE_URL is not set");
        return;
    };
    let owner = Client::signed_up(&app, "owner@example.com").await;
    let uncle = Client::signed_up(&app, "uncle@example.com").await;
    let stranger = Client::signed_up(&app, "stranger@example.com").await;
    let nobody = Client {
        app: app.clone(),
        token: String::new(),
    };

    let made = owner
        .post(
            "/banshabali",
            json!({"name": "Dhakal", "thar": "Dhakal", "my_name": "Owner"}),
        )
        .await;
    let tree = made["id"].as_str().expect("id").to_owned();
    let base = format!("/banshabali/{tree}");
    let birth = json!({"era": "ad", "year": 1985, "month": 4, "day": 9});
    let me = owner
        .add(
            &tree,
            "root",
            None,
            json!({"name": "Me", "sex": "m", "birth": birth}),
        )
        .await;
    let mother = owner
        .add(
            &tree,
            "mother",
            Some(&me),
            json!({"name": "Gita", "thar": "Adhikari"}),
        )
        .await;
    owner
        .add(
            &tree,
            "father",
            Some(&mother),
            json!({"name": "Hari", "thar": "Adhikari", "died": true}),
        )
        .await;

    // Only members, and nobody signed out.
    let (status, _) = stranger.call(Method::GET, &base, Value::Null).await;
    assert_eq!(status, StatusCode::NOT_FOUND, "a stranger learns nothing");
    let (status, _) = nobody.call(Method::GET, &base, Value::Null).await;
    assert_eq!(status, StatusCode::UNAUTHORIZED, "signed out");
    let op = json!({"op": {"kind": "remove", "person": me}});
    let (status, _) = stranger
        .call(Method::POST, &format!("{base}/changes"), op.clone())
        .await;
    assert_eq!(status, StatusCode::NOT_FOUND, "a stranger changes nothing");

    // The invitation names nobody, admits the relative, and cannot make an owner.
    let (status, _) = owner
        .call(
            Method::POST,
            &format!("{base}/invites"),
            json!({"role": "owner"}),
        )
        .await;
    assert_eq!(status, StatusCode::FORBIDDEN, "no owner links");
    let invite = owner
        .post(
            &format!("{base}/invites"),
            json!({"role": "contributor", "person": mother}),
        )
        .await;
    let join = format!(
        "/banshabali/join/{}",
        invite["token"].as_str().expect("token")
    );
    assert_eq!(
        nobody.get(&join).await,
        json!({"tree": "Dhakal", "by": "Owner"}),
        "preview"
    );
    let joined = uncle.post(&join, json!({"my_name": "Uncle"})).await;
    assert_eq!(joined["tree"], tree, "joined");
    assert_eq!(
        uncle.post(&join, json!({"my_name": "Uncle"})).await["tree"],
        tree,
        "again"
    );
    let (status, _) = uncle
        .call(Method::GET, "/banshabali/join/wrong", Value::Null)
        .await;
    assert_eq!(status, StatusCode::BAD_REQUEST, "unknown link");

    // A living person's full birth date is for reviewers and themself.
    let seen = uncle.get(&base).await;
    let facts = &person(&seen, &me).expect("me")["facts"];
    assert_eq!(facts["birth"]["year"], 1985, "year shown");
    assert_eq!(facts["birth"]["month"], Value::Null, "day and month hidden");
    let full = owner.get(&base).await;
    assert_eq!(
        person(&full, &me).expect("me")["facts"]["birth"]["day"],
        9,
        "owner sees all"
    );

    // The relative's change waits, and may build on their own waiting change.
    let aunt = uncle
        .add(
            &tree,
            "sibling",
            Some(&mother),
            json!({"name": "Maya", "sex": "f"}),
        )
        .await;
    uncle
        .add(
            &tree,
            "child",
            Some(&aunt),
            json!({"name": "Anil", "sex": "m"}),
        )
        .await;
    let full = owner.get(&base).await;
    assert!(person(&full, &aunt).is_none(), "not in the tree yet");
    assert_eq!(
        full["pending"].as_array().map(Vec::len),
        Some(2),
        "both wait"
    );
    let change = full["pending"][0]["id"].as_str().expect("id").to_owned();
    let act = |c: &str, a: &str| format!("{base}/changes/{c}/{a}");
    let (status, _) = uncle
        .call(Method::POST, &act(&change, "approve"), Value::Null)
        .await;
    assert_eq!(
        status,
        StatusCode::FORBIDDEN,
        "a contributor does not approve"
    );
    owner.post(&act(&change, "approve"), json!({})).await;
    let full = owner.get(&base).await;
    assert_eq!(
        person(&full, &aunt).expect("approved")["father"],
        person(&full, &mother).expect("mother")["father"],
        "same father"
    );
    let second = full["pending"][0]["id"].as_str().expect("id").to_owned();
    owner
        .post(&act(&second, "reject"), json!({"reason": "Which year?"}))
        .await;
    let history = uncle.get(&format!("{base}/changes")).await;
    assert!(
        history
            .as_array()
            .expect("list")
            .iter()
            .any(|c| c["reason"] == "Which year?"),
        "the sender sees why"
    );

    // Editing with the year-only birth keeps the full one, and never shows it back.
    let facts = json!({"name": "Me too", "sex": "m", "birth": {"era": "ad", "year": 1985}});
    let edit = json!({"op": {"kind": "edit", "person": me, "facts": facts}, "base_version": 2});
    uncle.post(&format!("{base}/changes"), edit).await;
    let seen = uncle.get(&base).await;
    assert_eq!(
        seen["pending"][0]["op"]["facts"]["birth"]["day"],
        Value::Null,
        "the kept date is not shown to its editor"
    );
    let full = owner.get(&base).await;
    let third = full["pending"][0]["id"].as_str().expect("id").to_owned();
    owner.post(&act(&third, "approve"), json!({})).await;
    let full = owner.get(&base).await;
    let row = person(&full, &me).expect("me");
    assert_eq!(row["facts"]["name"], "Me too", "renamed");
    assert_eq!(row["facts"]["birth"]["day"], 9, "full date kept");

    // A change written against an older version conflicts; the reviewer may insist.
    let stale = json!({"op": {"kind": "edit", "person": me, "facts": {"name": "Old", "sex": "m"}}, "base_version": 1});
    let (status, body) = owner
        .call(Method::POST, &format!("{base}/changes"), stale.clone())
        .await;
    assert_eq!(
        (status, &body["detail"]),
        (StatusCode::CONFLICT, &json!("changed_since")),
        "stale"
    );
    uncle.post(&format!("{base}/changes"), stale).await;
    let waiting = owner.get(&base).await["pending"][0]["id"]
        .as_str()
        .expect("id")
        .to_owned();
    let (status, _) = owner
        .call(Method::POST, &act(&waiting, "approve"), json!({}))
        .await;
    assert_eq!(status, StatusCode::CONFLICT, "noticed at review");
    owner
        .post(&act(&waiting, "approve"), json!({"anyway": true}))
        .await;
    owner.post(&act(&waiting, "undo"), json!({})).await;
    let full = owner.get(&base).await;
    assert_eq!(
        person(&full, &me).expect("me")["facts"]["name"],
        "Me too",
        "undone"
    );

    // Erasing leaves no trace of the name anywhere the family can read.
    let (status, _) = uncle
        .call(
            Method::DELETE,
            &format!("{base}/people/{aunt}"),
            Value::Null,
        )
        .await;
    assert_eq!(status, StatusCode::FORBIDDEN, "only the owner erases");
    let (status, _) = owner
        .call(
            Method::DELETE,
            &format!("{base}/people/{aunt}"),
            Value::Null,
        )
        .await;
    assert_eq!(status, StatusCode::NO_CONTENT, "erased");
    let after = format!(
        "{}{}",
        owner.get(&base).await,
        owner.get(&format!("{base}/changes")).await
    );
    assert!(
        !after.contains("Maya"),
        "gone from the tree and its history"
    );

    // A member taken out cannot come back through any link: the one they joined by, one they made,
    // or another member's. The family's blocked list lets them back.
    let cousin = Client::signed_up(&app, "cousin@example.com").await;
    cousin.post(&join, json!({"my_name": "Cousin"})).await;
    let other = owner
        .post(&format!("{base}/invites"), json!({"role": "viewer"}))
        .await;
    let other_join = format!(
        "/banshabali/join/{}",
        other["token"].as_str().expect("token")
    );
    let theirs = cousin
        .post(&format!("{base}/invites"), json!({"role": "viewer"}))
        .await;
    let their_join = format!(
        "/banshabali/join/{}",
        theirs["token"].as_str().expect("token")
    );
    let members = owner.get(&base).await;
    let cousin_id = members["members"]
        .as_array()
        .expect("members")
        .iter()
        .find(|m| m["name"] == "Cousin")
        .expect("cousin")["id"]
        .as_str()
        .expect("id")
        .to_owned();
    let (status, _) = owner
        .call(
            Method::DELETE,
            &format!("{base}/members/{cousin_id}"),
            Value::Null,
        )
        .await;
    assert!(status.is_success(), "taken out: {status}");
    let (status, body) = cousin
        .call(Method::POST, &join, json!({"my_name": "Cousin"}))
        .await;
    assert_eq!(
        status,
        StatusCode::FORBIDDEN,
        "blocked from the link they came by"
    );
    assert_eq!(body["detail"], "removed_from_tree", "told why");
    let (status, body) = cousin
        .call(Method::POST, &other_join, json!({"my_name": "Cousin"}))
        .await;
    assert_eq!(
        status,
        StatusCode::FORBIDDEN,
        "blocked from another member's link"
    );
    assert_eq!(body["detail"], "removed_from_tree", "told why");
    let (status, _) = nobody.call(Method::GET, &join, Value::Null).await;
    assert_eq!(status, StatusCode::OK, "others' links stay for the family");
    let (status, _) = nobody.call(Method::GET, &their_join, Value::Null).await;
    assert_eq!(
        status,
        StatusCode::BAD_REQUEST,
        "the links they made are gone"
    );
    let (status, _) = cousin.call(Method::GET, &base, Value::Null).await;
    assert_eq!(status, StatusCode::NOT_FOUND, "out of the tree");
    let blocked = owner.get(&format!("{base}/blocks")).await;
    let blocked_id = blocked
        .as_array()
        .and_then(|b| b.iter().find(|p| p["name"] == "Cousin"))
        .expect("on the blocked list")["id"]
        .as_str()
        .expect("id")
        .to_owned();
    let (status, _) = owner
        .call(
            Method::DELETE,
            &format!("{base}/blocks/{blocked_id}"),
            Value::Null,
        )
        .await;
    assert!(status.is_success(), "unblocked: {status}");
    let (status, _) = cousin
        .call(Method::POST, &other_join, json!({"my_name": "Cousin"}))
        .await;
    assert!(status.is_success(), "back in once unblocked: {status}");
    // Leaving of their own accord blocks nobody.
    let seat = cousin.get(&base).await["members"]
        .as_array()
        .and_then(|m| m.iter().find(|m| m["me"] == true))
        .expect("me")["id"]
        .as_str()
        .expect("id")
        .to_owned();
    let (status, _) = cousin
        .call(
            Method::DELETE,
            &format!("{base}/members/{seat}"),
            Value::Null,
        )
        .await;
    assert!(status.is_success(), "left: {status}");
    let blocked = owner.get(&format!("{base}/blocks")).await;
    assert_eq!(
        blocked.as_array().map(Vec::len),
        Some(0),
        "leaving is no block"
    );

    // The last owner cannot leave; deleting the account hands the tree on.
    let full = owner.get(&base).await;
    let mine = full["members"]
        .as_array()
        .expect("members")
        .iter()
        .find(|m| m["me"] == true);
    let mine = mine.expect("me")["id"].as_str().expect("id").to_owned();
    let (status, _) = owner
        .call(
            Method::DELETE,
            &format!("{base}/members/{mine}"),
            Value::Null,
        )
        .await;
    assert_eq!(status, StatusCode::CONFLICT, "a tree keeps an owner");
    let (status, _) = owner.call(Method::DELETE, "/auth/me", Value::Null).await;
    assert!(status.is_success(), "account deleted: {status}");
    let kept = uncle.get(&base).await;
    assert_eq!(kept["role"], "owner", "the tree is handed on");
    assert!(person(&kept, &me).is_some(), "the history stays");
    let (status, _) = uncle.call(Method::DELETE, "/auth/me", Value::Null).await;
    assert!(status.is_success(), "account deleted: {status}");
    let (status, _) = nobody.call(Method::GET, &join, Value::Null).await;
    assert_eq!(
        status,
        StatusCode::BAD_REQUEST,
        "an abandoned tree is deleted"
    );
}
