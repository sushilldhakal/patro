import { useRouterState } from "@tanstack/react-router";
import { EMAIL_LINK_PAGES, stashedLinkToken } from "./email-link-token";

/**
 * The `?token=` an emailed link carries, read from the router's location so it
 * works while the page is server-rendered (`window` does not exist there).
 * Read from the raw query string: the router's parsed `search` JSON-decodes
 * values, which would alter a token that happened to look like a number. On the emailed-link
 * pages the token was taken off the address at start (email-link-token.ts) and is read back here.
 */
export function useSearchToken(): string | null {
  const { token, pathname } = useRouterState({
    select: (state) => ({ token: new URLSearchParams(state.location.searchStr).get("token"), pathname: state.location.pathname }),
    structuralSharing: true,
  });
  return token ?? (EMAIL_LINK_PAGES.test(pathname) ? stashedLinkToken(pathname) : null);
}
