//! Included by the tests that need a signed-in account.
/// A signed-in account, made the way a person makes one: sign up, open the emailed link, sign in.
pub(crate) async fn signed_up(
    acc: &accounts::Accounts,
    email: &str,
    password: &str,
) -> accounts::accounts::IssuedTokens {
    let accounts::accounts::SignUpMail::Verify(link) =
        acc.sign_up(email, password).await.expect("sign up")
    else {
        panic!("a new address gets the sign-up link");
    };
    acc.verify_email(&link.token).await.expect("link opened");
    acc.sign_in(email, password).await.expect("signed in")
}
