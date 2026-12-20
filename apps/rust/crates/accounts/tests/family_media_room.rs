//! Family uploads cannot overrun a tree's file count or byte quota, even when sent at once.

#[path = "support/signed_up.rs"]
mod signed_up;
mod support;

use accounts::family::{TreeDetails, evidence::NewMedia, media::Storage};

const PNG: [u8; 67] = [
    0x89, 0x50, 0x4e, 0x47, 0xd, 0xa, 0x1a, 0xa, 0x0, 0x0, 0x0, 0xd, 0x49, 0x48, 0x44, 0x52, 0x0,
    0x0, 0x0, 0x1, 0x0, 0x0, 0x0, 0x1, 0x8, 0x0, 0x0, 0x0, 0x0, 0x3a, 0x7e, 0x9b, 0x55, 0x0, 0x0,
    0x0, 0xa, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x60, 0x0, 0x0, 0x0, 0x2, 0x0, 0x1, 0x48,
    0xaf, 0xa4, 0x71, 0x0, 0x0, 0x0, 0x0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
];

fn photo() -> NewMedia {
    serde_json::from_value(serde_json::json!({"kind": "photo", "title": "x"})).expect("media")
}

#[tokio::test]
async fn uploads_sent_together_stay_within_the_limits() {
    let Some(acc) = support::scratch().await else {
        return;
    };
    let dir = std::env::temp_dir().join(format!("patro-media-{}", std::process::id()));
    let acc = acc.with_family_storage(Storage::Folder(dir.clone()));
    let tokens = signed_up::signed_up(&acc, "owner@example.com", "a long password").await;
    let user = acc
        .current_user(&tokens.access_token)
        .await
        .expect("user")
        .id;
    let details = TreeDetails {
        name: "Tree".into(),
        thar: String::new(),
        gotra: String::new(),
        kuldevata: String::new(),
        multhalo: String::new(),
    };
    let tree = acc
        .create_family_tree(&user, &details, "Owner")
        .await
        .expect("tree")["id"]
        .as_str()
        .expect("id")
        .to_owned();

    let url = std::env::var("PATRO_RS_TEST_DATABASE_URL").expect("url");
    let (db, conn) = tokio_postgres::connect(&url, tokio_postgres::NoTls)
        .await
        .expect("db");
    tokio::spawn(conn);
    // 1,999 of the 2,000 files a tree may hold: five uploads at once, exactly one fits.
    db.execute(
        "INSERT INTO family_media (id, tree_id, user_id, user_name, kind, title, object_key, content_type, bytes, status)
         SELECT 'm' || g, $1, $2, 'Owner', 'photo', 'x', 'k' || g, 'image/png', 1, 'approved'
         FROM generate_series(1, 1999) g",
        &[&tree, &user],
    )
    .await
    .expect("fill");
    let new = photo();
    let upload = || acc.add_family_media(&user, &tree, &new, PNG.to_vec());
    let results = tokio::join!(upload(), upload(), upload(), upload(), upload());
    let kept = [
        results.0.is_ok(),
        results.1.is_ok(),
        results.2.is_ok(),
        results.3.is_ok(),
        results.4.is_ok(),
    ]
    .into_iter()
    .filter(|ok| *ok)
    .count();
    assert_eq!(kept, 1, "only one file had room");
    let count: i64 = db
        .query_one(
            "SELECT count(*) FROM family_media WHERE tree_id = $1",
            &[&tree],
        )
        .await
        .expect("count")
        .get(0);
    assert_eq!(count, 2000);
    let files = std::fs::read_dir(&dir).map_or(0, Iterator::count);
    assert_eq!(files, 1, "refused uploads were deleted from storage");

    // Bytes: a tree whose stored files reach its quota refuses even a small file.
    db.execute("DELETE FROM family_media WHERE tree_id = $1", &[&tree])
        .await
        .expect("empty");
    db.execute(
        "INSERT INTO family_media (id, tree_id, user_id, user_name, kind, title, object_key, content_type, bytes, status)
         VALUES ('big', $1, $2, 'Owner', 'document', 'x', 'big', 'application/pdf', 1073741800, 'approved')",
        &[&tree, &user],
    )
    .await
    .expect("big");
    assert!(
        acc.add_family_media(&user, &tree, &new, PNG.to_vec())
            .await
            .is_err()
    );
    let _ = std::fs::remove_dir_all(&dir);
}
