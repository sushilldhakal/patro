import { joinedPages } from "@vedic-patro/features/common";
import { elementHref } from "@/lib/element-routes";

const joined = joinedPages(elementHref, (id) => `/sait/${id}`);
export const { ECLIPSE_PAGE, GOCHAR_PAGE, ELEMENT_PAGES, SAIT_PAGES } = joined;
const PAGES = joined.all;

const pageOf = (href: string) => PAGES.find((p) => p.tabs.some((t) => t.href === href));

/** The link a path is reached by: its joined page's, or itself. */
export function primaryHref(path: string): string {
  return pageOf(path)?.href ?? path;
}

/** True for a link another link's tabs already cover (menus leave it out). */
export function isJoinedAway(href: string): boolean {
  return primaryHref(href) !== href;
}

/** The joined page's name for its one link, or null for any other link. */
export function joinedLabelKey(href: string): string | null {
  return pageOf(href)?.labelKey ?? null;
}
