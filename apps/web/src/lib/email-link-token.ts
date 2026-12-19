// Imported first by entry-client: an emailed link's `?token=` (a live reset or verify credential)
// comes off the address before analytics, Sentry or the router read it; the page reads it from here.
const KEY = "email_link_token";

/** The pages emailed links open (apps/rust/crates/accounts/src/emailer.rs). */
export const EMAIL_LINK_PAGES = /^\/(reset-password|verify-email)\/?$/;

if (typeof window !== "undefined") {
  try {
    const url = new URL(window.location.href);
    const token = url.searchParams.get("token");
    if (token && EMAIL_LINK_PAGES.test(url.pathname)) {
      sessionStorage.setItem(KEY, token);
      url.searchParams.delete("token");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
  } catch {
    // Storage blocked: the token stays in the address, as before.
  }
}

/** The token taken off an emailed link's address in this tab. */
export function stashedLinkToken(): string | null {
  try {
    return typeof window === "undefined" ? null : sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}
