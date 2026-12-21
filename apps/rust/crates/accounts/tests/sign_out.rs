//! Sign-out ends the whole sign-in: no token of it can refresh again, so it cannot come back once
//! its signed-out mark is pruned.

mod support;

#[tokio::test]
async fn sign_out_ends_every_token_of_the_sign_in() {
    let Some(acc) = support::scratch().await else {
        return;
    };
    let (first, _) = acc
        .sign_up("someone@example.com", "a long password")
        .await
        .expect("sign up");
    let second = acc
        .refresh_session(&first.refresh_token)
        .await
        .expect("rotated");
    // Signed out with the older token (a device that missed the rotation's reply): the newer one ends too.
    acc.sign_out(&first.refresh_token).await.expect("sign out");
    assert!(
        acc.refresh_session(&second.refresh_token).await.is_err(),
        "the successor is revoked"
    );
    assert!(
        acc.current_user(&second.access_token).await.is_err(),
        "its access token stops at once"
    );
    // Pruning never drops the signed-out mark while a token of the sign-in is still in date.
    acc.prune_expired().await;
    assert!(acc.current_user(&second.access_token).await.is_err());
}
