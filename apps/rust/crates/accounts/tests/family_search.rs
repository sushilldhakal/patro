//! The public tree search is indexed (trigrams) and still finds trees by any of their words.

mod support;

#[tokio::test]
async fn public_search_is_indexed() {
    let Some(acc) = support::scratch().await else {
        return;
    };
    let url = std::env::var("PATRO_RS_TEST_DATABASE_URL").expect("url");
    let (client, conn) = tokio_postgres::connect(&url, tokio_postgres::NoTls)
        .await
        .expect("db");
    tokio::spawn(conn);
    let index: Option<String> = client
        .query_opt(
            "SELECT indexdef FROM pg_indexes WHERE indexname = 'ix_family_trees_public_search'",
            &[],
        )
        .await
        .expect("query")
        .map(|r| r.get(0));
    assert!(
        index.is_some_and(|d| d.contains("gin_trgm_ops")),
        "the trigram index is made"
    );
    client
        .batch_execute(
            "INSERT INTO family_trees (id, name, thar, gotra, multhalo, visibility) VALUES
             ('t1', 'Dhakal family', 'Dhakal', 'Kaushik', 'Gulmi', 'public'),
             ('t2', 'Hidden', 'Dhakal', '', '', 'private');",
        )
        .await
        .expect("trees");
    let found = acc.public_family_trees("kaush").await.expect("search");
    let ids: Vec<&str> = found
        .as_array()
        .expect("list")
        .iter()
        .filter_map(|t| t["id"].as_str())
        .collect();
    assert_eq!(ids, ["t1"], "matches inside a word, public trees only");
}
