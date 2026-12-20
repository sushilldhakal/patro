//! Banshabali over HTTP: files, sources, claims, public trees and connected families.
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

async fn app(outbox: accounts::Outbox) -> Option<Router> {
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
    cfg.admin_api_key = Some("family-admin".into());
    let dir = std::env::temp_dir().join(format!("family-media-{}", std::process::id()));
    let layer = accounts::Accounts::new(cfg)
        .expect("pool")
        .with_outbox(outbox)
        .with_family_storage(accounts::family::media::Storage::Folder(dir));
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

    /// Sends a file as the body.
    async fn upload(&self, path: &str, bytes: &[u8]) -> (StatusCode, Value) {
        let request = Request::builder()
            .method(Method::POST)
            .uri(path)
            .header("authorization", format!("Bearer {}", self.token))
            .body(Body::from(bytes.to_vec()))
            .expect("request");
        let response = self.app.clone().oneshot(request).await.expect("response");
        let status = response.status();
        let bytes = axum::body::to_bytes(response.into_body(), 10_000_000)
            .await
            .expect("body");
        (
            status,
            serde_json::from_slice(&bytes).unwrap_or(Value::Null),
        )
    }

    async fn admin(&self, method: Method, path: &str) -> (StatusCode, Value) {
        let request = Request::builder()
            .method(method)
            .uri(path)
            .header("x-admin-key", "family-admin")
            .body(Body::empty())
            .expect("request");
        let response = self.app.clone().oneshot(request).await.expect("response");
        let status = response.status();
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

/// The smallest JPEG the server keeps, with a place written in it.
fn photo() -> Vec<u8> {
    let mut b = vec![0xFF, 0xD8, 0xFF, 0xE1, 0x00, 0x10];
    b.extend_from_slice(b"Exif\0\0SECRETGP");
    b.extend_from_slice(&[0xFF, 0xDA, 0, 2, 1, 2, 3, 0xFF, 0xD9]);
    b
}

async fn member_id(owner: &Client, tree: &str, name: &str) -> String {
    let t = owner.get(&format!("/banshabali/{tree}")).await;
    let members = t["members"].as_array().expect("members");
    let m = members.iter().find(|m| m["name"] == name).expect("member");
    m["id"].as_str().expect("id").to_owned()
}

async fn invited(owner: &Client, app: &Router, tree: &str, email: &str, name: &str) -> Client {
    let guest = Client::signed_up(app, email).await;
    let i = owner
        .post(
            &format!("/banshabali/{tree}/invites"),
            json!({"role": "contributor"}),
        )
        .await;
    let join = format!("/banshabali/join/{}", i["token"].as_str().expect("token"));
    guest.post(&join, json!({"my_name": name})).await;
    guest
}

#[tokio::test]
#[expect(
    clippy::too_many_lines,
    reason = "one family's story, each step on the state the last one left"
)]
async fn evidence_claims_public_and_connected_trees() {
    let outbox = std::sync::Arc::clone(&OUTBOX);
    let Some(app) = app(std::sync::Arc::clone(&outbox)).await else {
        eprintln!("skipped: PATRO_RS_TEST_DATABASE_URL is not set");
        return;
    };
    let owner = Client::signed_up(&app, "owner@example.com").await;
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
    let born = |y: i32| json!({"era": "ad", "year": y});
    let me = owner
        .add(
            &tree,
            "root",
            None,
            json!({"name": "Me", "sex": "m", "birth": born(1985)}),
        )
        .await;
    let gita = owner
        .add(
            &tree,
            "mother",
            Some(&me),
            json!({"name": "Gita Dhakal", "thar": "Adhikari", "birth": born(1955)}),
        )
        .await;
    let narayan = owner
        .add(
            &tree,
            "father",
            Some(&me),
            json!({"name": "Narayan", "thar": "Dhakal", "birth": born(1950)}),
        )
        .await;
    let ram = owner
        .add(
            &tree,
            "father",
            Some(&narayan),
            json!({"name": "Ram", "died": true, "birth": born(1920)}),
        )
        .await;
    let child = owner
        .add(
            &tree,
            "child",
            Some(&me),
            json!({"name": "Arush", "sex": "m", "birth": born(2015)}),
        )
        .await;
    let uncle = invited(&owner, &app, &tree, "uncle@example.com", "Uncle").await;

    // Photos: no place kept, a relative's waits, a script is refused, links expire and cannot be made up.
    let (status, _) = uncle
        .upload(
            &format!("{base}/media?person={ram}&kind=photo"),
            b"<script>",
        )
        .await;
    assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY, "not a picture");
    let (status, _) = stranger
        .upload(&format!("{base}/media?person={ram}&kind=photo"), &photo())
        .await;
    assert_eq!(status, StatusCode::NOT_FOUND, "not a member");
    let (status, sent) = uncle
        .upload(
            &format!("{base}/media?person={ram}&kind=portrait&title=Old%20photo"),
            &photo(),
        )
        .await;
    assert_eq!(
        (status, &sent["status"]),
        (StatusCode::OK, &json!("pending")),
        "waits"
    );
    let media = sent["id"].as_str().expect("id").to_owned();
    let seen = owner.get(&format!("{base}/evidence")).await;
    let url = seen["media"][0]["url"].as_str().expect("url").to_owned();
    let file = app
        .clone()
        .oneshot(Request::get(&url).body(Body::empty()).expect("request"))
        .await
        .expect("response");
    assert_eq!(file.status(), StatusCode::OK, "a good link");
    assert_eq!(
        file.headers()["cache-control"],
        "private, max-age=3600",
        "never in a shared cache"
    );
    let bytes = axum::body::to_bytes(file.into_body(), 1_000_000)
        .await
        .expect("body");
    assert!(
        !bytes.windows(6).any(|w| w == b"SECRET"),
        "the place is gone"
    );
    for bad in [
        url.replace("mark=", "mark=0"),
        url.replace("until=", "until=9"),
        format!("/family-media/{media}"),
    ] {
        let r = app
            .clone()
            .oneshot(Request::get(&bad).body(Body::empty()).expect("request"))
            .await
            .expect("response");
        assert_eq!(r.status(), StatusCode::NOT_FOUND, "{bad}");
    }
    assert_eq!(
        owner.get(&base).await["portraits"],
        json!({}),
        "not shown before approval"
    );
    let answer = |kind: &str, id: &str, a: &str| format!("{base}/evidence/{kind}/{id}/{a}");
    let (status, _) = uncle
        .call(
            Method::POST,
            &answer("media", &media, "approve"),
            Value::Null,
        )
        .await;
    assert_eq!(status, StatusCode::FORBIDDEN, "not a reviewer");
    owner
        .post(&answer("media", &media, "approve"), json!({}))
        .await;
    assert!(
        owner.get(&base).await["portraits"][&ram].is_string(),
        "now the portrait"
    );

    // Verified needs a source.
    let verify = |v: i32| {
        json!({"op": {"kind": "edit", "person": ram, "facts": {"name": "Ram", "sex": "m", "died": true,
        "birth": born(1920), "marks": {"birth": "verified"}}}, "base_version": v})
    };
    let (status, body) = owner
        .call(Method::POST, &format!("{base}/changes"), verify(1))
        .await;
    assert_eq!(
        (status, &body["detail"]),
        (StatusCode::UNPROCESSABLE_ENTITY, &json!("source_needed")),
        "no source yet"
    );
    let source = json!({"person": ram, "fields": ["birth"], "kind": "banshabali", "title": "Old banshabali", "reference": "page 14", "media": media});
    let s = uncle.post(&format!("{base}/sources"), source).await;
    let (status, _) = owner
        .call(Method::POST, &format!("{base}/changes"), verify(1))
        .await;
    assert_eq!(
        status,
        StatusCode::UNPROCESSABLE_ENTITY,
        "a waiting source does not count"
    );
    owner
        .post(
            &answer("sources", s["id"].as_str().expect("id"), "approve"),
            json!({}),
        )
        .await;
    owner.post(&format!("{base}/changes"), verify(1)).await;
    let t = owner.get(&base).await;
    assert_eq!(
        person(&t, &ram).expect("ram")["facts"]["marks"]["birth"],
        "verified",
        "supported"
    );

    // Claiming one's place, private details, and editing oneself without review.
    let (status, body) = uncle
        .call(
            Method::POST,
            &format!("{base}/people/{child}/claim"),
            json!({}),
        )
        .await;
    assert_eq!(
        (status, &body["detail"]),
        (StatusCode::UNPROCESSABLE_ENTITY, &json!("too_young")),
        "a child"
    );
    let (status, _) = uncle
        .call(
            Method::POST,
            &format!("{base}/people/{ram}/claim"),
            json!({}),
        )
        .await;
    assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY, "not living");
    uncle
        .post(
            &format!("{base}/people/{narayan}/claim"),
            json!({"reason": "I am Narayan"}),
        )
        .await;
    let private = format!("{base}/people/{narayan}/private");
    let (status, _) = uncle
        .call(Method::PUT, &private, json!({"phone": "1"}))
        .await;
    assert_eq!(status, StatusCode::FORBIDDEN, "not confirmed yet");
    let t = owner.get(&base).await;
    let claim = t["claims"][0]["id"].as_str().expect("claim").to_owned();
    owner
        .post(&format!("{base}/claims/{claim}/approve"), json!({}))
        .await;
    let mine = json!({"phone": "98", "blood_group": "O+", "shared": false});
    let (status, _) = uncle.call(Method::PUT, &private, mine).await;
    assert_eq!(status, StatusCode::NO_CONTENT, "his own");
    assert_eq!(
        owner.get(&private).await,
        Value::Null,
        "not even the owner, unless shared"
    );
    uncle
        .call(
            Method::PUT,
            &private,
            json!({"phone": "98", "shared": true}),
        )
        .await;
    assert_eq!(
        owner.get(&private).await["phone"],
        "98",
        "shared with the family"
    );
    let own = |facts: Value| json!({"op": {"kind": "edit", "person": narayan, "facts": facts}});
    let done = uncle
        .post(&format!("{base}/changes"), own(json!({"name": "Narayan", "sex": "m", "thar": "Dhakal", "birth": born(1950), "occupation": "Teacher"})))
        .await;
    assert_eq!(done["status"], "approved", "his own work, at once");
    let done = uncle
        .post(
            &format!("{base}/changes"),
            own(json!({"name": "Narayan", "sex": "m", "thar": "Sharma", "birth": born(1950)})),
        )
        .await;
    assert_eq!(done["status"], "pending", "his family name is lineage");

    // Public only when the admin agrees, and then no living person shows.
    let public = format!("/banshabali/public/{tree}");
    let (status, _) = nobody.call(Method::GET, &public, Value::Null).await;
    assert_eq!(status, StatusCode::NOT_FOUND, "private");
    let (status, _) = uncle
        .call(
            Method::PATCH,
            &format!("{base}/sharing"),
            json!({"visibility": "public"}),
        )
        .await;
    assert_eq!(status, StatusCode::FORBIDDEN, "only the owner asks");
    owner
        .call(
            Method::PATCH,
            &format!("{base}/sharing"),
            json!({"visibility": "public"}),
        )
        .await;
    let (status, _) = nobody.call(Method::GET, &public, Value::Null).await;
    assert_eq!(status, StatusCode::NOT_FOUND, "asking is not enough");
    let (status, _) = stranger
        .call(Method::GET, "/v1/admin/banshabali", Value::Null)
        .await;
    assert!(status.is_client_error(), "not an admin");
    let (status, preview) = owner
        .admin(Method::GET, &format!("/v1/admin/banshabali/trees/{tree}"))
        .await;
    assert_eq!(status, StatusCode::OK, "admin sees it");
    assert!(
        !preview.to_string().contains("Arush"),
        "as the public would"
    );
    let (status, _) = owner
        .admin(
            Method::POST,
            &format!("/v1/admin/banshabali/trees/{tree}/approve"),
        )
        .await;
    assert_eq!(status, StatusCode::NO_CONTENT, "approved");
    let t = nobody.get(&public).await;
    let text = t.to_string();
    for secret in [
        "\"Me\"", "Arush", "Narayan", "Gita", "Uncle", "Owner", "1985", "Teacher",
    ] {
        assert!(!text.contains(secret), "{secret} must not be public");
    }
    assert!(
        text.contains("Ram") && person(&t, &child).expect("place")["hidden"] == true,
        "the dead show"
    );
    let listed = nobody.get("/banshabali/public?q=dhak").await;
    assert_eq!(listed[0]["id"], tree, "findable");
    assert!(
        nobody
            .get("/banshabali/public?q=%25%25%25")
            .await
            .as_array()
            .expect("list")
            .is_empty(),
        "no wildcard"
    );
    let evidence = nobody.get(&format!("{public}/evidence")).await;
    assert_eq!(
        evidence["media"].as_array().map(Vec::len),
        Some(1),
        "Ram's photo"
    );

    // A stranger may send something about the dead, not touch or see the living, and can be blocked.
    let submit = format!("{base}/changes");
    let brother = |anchor: &str| json!({"op": {"kind": "add", "relation": "spouse", "anchor": anchor, "facts": {"name": "Parbati", "sex": "f"}}, "my_name": "Kin"});
    let (status, _) = stranger.call(Method::POST, &submit, brother(&me)).await;
    assert_eq!(status, StatusCode::FORBIDDEN, "a living person");
    let sent = stranger.post(&submit, brother(&ram)).await;
    assert_eq!(sent["status"], "pending", "waits");
    let (status, _) = stranger.call(Method::GET, &submit, Value::Null).await;
    assert_eq!(status, StatusCode::FORBIDDEN, "no history for outsiders");
    let (status, _) = stranger
        .call(
            Method::POST,
            &format!("{base}/invites"),
            json!({"role": "viewer"}),
        )
        .await;
    assert_eq!(
        status,
        StatusCode::FORBIDDEN,
        "no invitations from outsiders"
    );
    stranger
        .post(&format!("{base}/report"), json!({"reason": "wrong"}))
        .await;
    let (_, admin) = owner.admin(Method::GET, "/v1/admin/banshabali").await;
    assert_eq!(admin["reports"][0]["reason"], "wrong");
    assert!(
        admin["reports"][0]["by"]["email"].is_string(),
        "the admin sees who reported"
    );
    {
        let sent = outbox.lock().expect("outbox").clone();
        let notice = sent
            .iter()
            .find(|m| m["kind"] == "admin" && m["text"] == "A family tree was reported")
            .expect("the admin inbox is told");
        assert_eq!(notice["to"], "vedicnepalpatro@gmail.com");
        let facts = notice["facts"].to_string();
        assert!(
            facts.contains("wrong") && facts.contains("Dhakal"),
            "the email says what and where: {facts}"
        );
    }
    let report = admin["reports"][0]["id"]
        .as_str()
        .expect("report")
        .to_owned();
    owner
        .admin(
            Method::POST,
            &format!("/v1/admin/banshabali/reports/{report}/close"),
        )
        .await;
    owner
        .post(
            &format!("{base}/blocks/{}", sent["id"].as_str().expect("id")),
            json!({}),
        )
        .await;
    let (status, _) = stranger.call(Method::POST, &submit, brother(&ram)).await;
    assert_eq!(status, StatusCode::NOT_FOUND, "blocked");
    let t = owner.get(&base).await;
    assert!(
        !t["pending"].to_string().contains("Parbati"),
        "what they sent is gone"
    );

    // Another family: found by likeness, both agree, both approve, and it can be ended.
    let hari = Client::signed_up(&app, "hari@example.com").await;
    let made = hari
        .post(
            "/banshabali",
            json!({"name": "Adhikari", "thar": "Adhikari", "my_name": "Hari"}),
        )
        .await;
    let other = made["id"].as_str().expect("id").to_owned();
    let theirs = format!("/banshabali/{other}");
    let g2 = hari
        .add(
            &other,
            "root",
            None,
            json!({"name": "गीता अधिकारी", "sex": "f", "thar": "अधिकारी", "birth": born(1956)}),
        )
        .await;
    hari.add(
        &other,
        "spouse",
        Some(&g2),
        json!({"name": "नारायण", "sex": "m"}),
    )
    .await;
    let dad = hari
        .add(
            &other,
            "father",
            Some(&g2),
            json!({"name": "Hariprasad", "died": true, "birth": born(1925)}),
        )
        .await;
    let brother = hari
        .add(
            &other,
            "sibling",
            Some(&g2),
            json!({"name": "Ramesh", "sex": "m", "birth": born(1958)}),
        )
        .await;
    let (status, _) = owner.call(Method::GET, &theirs, Value::Null).await;
    assert_eq!(status, StatusCode::NOT_FOUND, "not connected");
    let ask = json!({"tree": other});
    let (status, _) = owner
        .call(Method::POST, &format!("{base}/links"), ask.clone())
        .await;
    assert_eq!(status, StatusCode::NOT_FOUND, "not findable");
    hari.call(
        Method::PATCH,
        &format!("{theirs}/sharing"),
        json!({"discoverable": true}),
    )
    .await;
    let hint = owner.get(&format!("{base}/suggestions")).await;
    assert_eq!(hint[0]["matches"], 2, "Gita and her husband");
    assert_eq!(
        hint[0]["name"],
        Value::Null,
        "a private family is not named"
    );
    let link = owner.post(&format!("{base}/links"), ask).await;
    let link = link["id"].as_str().expect("id").to_owned();
    let (status, _) = owner
        .call(
            Method::POST,
            &format!("{base}/links/{link}/agree"),
            Value::Null,
        )
        .await;
    assert_eq!(status, StatusCode::FORBIDDEN, "cannot agree for them");
    let before = owner.get(&format!("{base}/links")).await;
    assert!(
        !before.to_string().contains("Hariprasad"),
        "nothing before they agree"
    );
    hari.post(&format!("{theirs}/links/{link}/agree"), json!({}))
        .await;
    let compare = owner.get(&format!("{base}/links")).await;
    assert_eq!(
        compare[0]["suggested"][0]["theirs"]["id"], g2,
        "suggested, not merged"
    );
    let pair = json!({"mine": gita, "theirs": g2});
    let (status, _) = stranger
        .call(
            Method::POST,
            &format!("{base}/links/{link}/pairs"),
            pair.clone(),
        )
        .await;
    assert!(status.is_client_error(), "strangers propose nothing");
    owner
        .post(&format!("{base}/links/{link}/pairs"), pair)
        .await;
    let compare = hari.get(&format!("{theirs}/links")).await;
    let pid = compare[0]["pairs"][0]["id"]
        .as_str()
        .expect("pair")
        .to_owned();
    let (status, _) = owner.call(Method::GET, &theirs, Value::Null).await;
    assert_eq!(
        status,
        StatusCode::NOT_FOUND,
        "one family's yes is not enough"
    );
    let act = |b: &str, a: &str| format!("{b}/links/{link}/pairs/{pid}/{a}");
    owner.post(&act(&base, "approve"), json!({})).await;
    let (status, _) = owner.call(Method::GET, &theirs, Value::Null).await;
    assert_eq!(
        status,
        StatusCode::NOT_FOUND,
        "approving twice is still one family"
    );
    hari.post(&act(&theirs, "approve"), json!({})).await;
    let t = owner.get(&base).await;
    assert_eq!(
        t["links"][0]["pairs"][0],
        json!({"mine": gita, "theirs": g2}),
        "connected"
    );
    let across = uncle.get(&theirs).await;
    assert_eq!(across["role"], "linked", "any member looks across");
    assert!(
        person(&across, &dad).expect("dad")["facts"]["name"] == "Hariprasad",
        "their ancestor"
    );
    assert_eq!(
        person(&across, &brother).expect("brother")["hidden"],
        true,
        "their living stay hidden"
    );
    assert_eq!(across["members"], json!([]), "nor their members");
    let (status, _) = owner
        .call(
            Method::POST,
            &format!("{theirs}/changes"),
            json!({"op": {"kind": "remove", "person": dad}}),
        )
        .await;
    assert_eq!(status, StatusCode::FORBIDDEN, "their history is theirs");
    let (status, _) = uncle
        .call(Method::POST, &act(&base, "end"), Value::Null)
        .await;
    assert_eq!(status, StatusCode::FORBIDDEN, "not a reviewer");
    hari.post(&act(&theirs, "end"), json!({})).await;
    let (status, _) = owner.call(Method::GET, &theirs, Value::Null).await;
    assert_eq!(status, StatusCode::NOT_FOUND, "ended");
    assert!(
        person(&owner.get(&base).await, &gita).is_some(),
        "nothing was merged or lost"
    );
    let code = hari
        .post(&format!("{theirs}/connect-code"), json!({}))
        .await;
    let (status, _) = owner
        .call(
            Method::POST,
            &format!("{base}/links"),
            json!({"code": code["code"]}),
        )
        .await;
    assert_eq!(
        status,
        StatusCode::CONFLICT,
        "one open link between two families"
    );
    let (status, _) = stranger
        .call(
            Method::GET,
            &format!("/banshabali/join/{}", code["code"].as_str().expect("code")),
            Value::Null,
        )
        .await;
    assert_eq!(
        status,
        StatusCode::BAD_REQUEST,
        "a connect code does not join"
    );

    // Erasing takes the photos and sources too, and the notices named nobody.
    let (status, _) = owner
        .call(Method::DELETE, &format!("{base}/people/{ram}"), Value::Null)
        .await;
    assert_eq!(status, StatusCode::NO_CONTENT, "erased");
    let left = owner.get(&format!("{base}/evidence")).await;
    assert_eq!(
        left,
        json!({"media": [], "sources": []}),
        "nothing kept about them"
    );
    let gone = app
        .clone()
        .oneshot(Request::get(&url).body(Body::empty()).expect("request"))
        .await
        .expect("response");
    assert_eq!(gone.status(), StatusCode::NOT_FOUND, "nor the file");
    let uncle_member = member_id(&owner, &tree, "Uncle").await;
    owner
        .call(
            Method::DELETE,
            &format!("{base}/members/{uncle_member}"),
            Value::Null,
        )
        .await;
    assert_eq!(
        owner.get(&private).await,
        Value::Null,
        "private details go with the member"
    );
    tokio::time::sleep(std::time::Duration::from_millis(300)).await;
    let sent = outbox.lock().expect("outbox").clone();
    assert!(!sent.is_empty(), "admins or reviewers were told");
    let text = json!(sent).to_string();
    for name in ["Narayan", "Gita", "Arush"] {
        assert!(!text.contains(name), "{name} is in no notice");
    }
}
