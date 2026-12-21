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
      // Kept with its page, so a verify token is never offered to the reset page (or the reverse).
      sessionStorage.setItem(KEY, JSON.stringify({ page: url.pathname.replace(/\/$/, ""), token }));
      url.searchParams.delete("token");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
  } catch {
    // Storage blocked: the token stays in the address, as before.
  }
}

/** The token taken off an emailed link's address in this tab, for that link's own page only. */
export function stashedLinkToken(pathname: string): string | null {
  try {
    if (typeof window === "undefined") return null;
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { page?: unknown; token?: unknown } | null;
    return saved?.page === pathname.replace(/\/$/, "") && typeof saved.token === "string" ? saved.token : null;
  } catch {
    return null;
  }
}

/** Forgets the stashed token once it has been used: a spent credential is not kept for the tab's life. */
export function clearLinkToken(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Storage blocked: nothing was stashed.
  }
}
