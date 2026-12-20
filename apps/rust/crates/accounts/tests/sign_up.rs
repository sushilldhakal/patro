//! Signing up never says whether an address already has an account: the account is made by the emailed link.

mod support;

use accounts::{AccountError, accounts::SignUpMail};

#[tokio::test]
async fn sign_up_is_email_first() {
    let Some(acc) = support::scratch().await else {
        return;
    };
    let SignUpMail::Verify(link) = acc
        .sign_up("New@Example.com", "a long password")
        .await
        .expect("sign up")
    else {
        panic!("a new address gets the sign-up link");
    };
    assert_eq!(link.to, "new@example.com");
    assert_eq!(
        acc.sign_in("new@example.com", "a long password")
            .await
            .err(),
        Some(AccountError::InvalidCredentials),
        "no account, so nothing to sign in to, before the link is opened"
    );
    // A second sign-up replaces the first link.
    let SignUpMail::Verify(second) = acc
        .sign_up("new@example.com", "another password")
        .await
        .expect("again")
    else {
        panic!("still new");
    };
    assert!(
        acc.verify_email(&link.token).await.is_err(),
        "the older link is spent"
    );
    acc.verify_email(&second.token)
        .await
        .expect("the newest link makes the account");
    assert!(
        acc.verify_email(&second.token).await.is_err(),
        "and only once"
    );
    let tokens = acc
        .sign_in("new@example.com", "another password")
        .await
        .expect("signed in");
    let user = acc.current_user(&tokens.access_token).await.expect("user");
    assert!(user.is_verified, "the link proved the address");

    // The address now has an account: a sign-up mails its owner a reset link, and the password is not changed.
    let SignUpMail::Reset(reset) = acc
        .sign_up("new@example.com", "stranger's password")
        .await
        .expect("taken")
    else {
        panic!("an existing account gets a reset link");
    };
    assert_eq!(reset.to, "new@example.com");
    assert_eq!(
        acc.sign_in("new@example.com", "stranger's password")
            .await
            .err(),
        Some(AccountError::InvalidCredentials)
    );
    acc.sign_in("new@example.com", "another password")
        .await
        .expect("owner still gets in");
}
