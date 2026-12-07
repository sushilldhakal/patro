import type { NavIconName } from "@vedic-patro/icons";
import { SITEMAP_ELEMENT_IDS, SITEMAP_SAIT_CATEGORIES } from "@vedic-patro/features/common";
import type { PanchangaLocation } from "@/components/panchanga/use-panchanga-location";
import type { CalendarEra } from "@/lib/patro-era";
import { patroRouteLinkSearch, type PatroDayLinkBrowse } from "@/lib/url-state";

/**
 * The website's copy of the app's page categories (apps/mobile/lib/nav-hubs.ts + joined-pages.ts):
 * the same cards in the same order, with website addresses. Keep the two in step.
 */
export type HubId = "panchanga" | "jyotish" | "tools";
export type HubLink = { href: string; labelKey: string; icon: NavIconName | "map-pin" | "calendar" | "chart-column" | "headphones" };
export type HubSection = { id: string; titleKey: string; links: HubLink[] };
export type Hub = { id: HubId; href: string; titleKey: string; tabKey: string; icon: NavIconName; sections: HubSection[] };

/** One page with its subjects as tabs: one link leads to it, and each old address opens its own tab. */
export type JoinedPage = { href: string; labelKey: string; tabs: HubLink[] };

const elementHref = (id: string) => `/panchanga/element/${id}`;
const saitHref = (id: string) => (id === "vivah" ? "/vivah-sait" : `/sait/${id}`);

const elementPage = (labelKey: string, tabs: [id: string, icon: NavIconName][]): JoinedPage => ({
  href: elementHref(tabs[0]![0]),
  labelKey,
  tabs: tabs.map(([id, icon]) => ({ href: elementHref(id), labelKey: `panchanga_elements.${id}.title`, icon })),
});
const saitPage = (labelKey: string, tabs: [id: string, icon: NavIconName][]): JoinedPage => ({
  href: saitHref(tabs[0]![0]),
  labelKey,
  tabs: tabs.map(([id, icon]) => ({ href: saitHref(id), labelKey: `sait.categories.${id}`, icon })),
});

export const ECLIPSE_PAGE: JoinedPage = {
  href: "/panchanga/surya-grahan",
  labelKey: "ui.hubs.eclipses",
  tabs: [
    { href: "/panchanga/surya-grahan", labelKey: "graha_pages.eclipse_solar.title", icon: "eclipse" },
    { href: "/panchanga/chandra-grahan", labelKey: "graha_pages.eclipse_lunar.title", icon: "sun-moon" },
  ],
};

export const JOINED_PAGES: JoinedPage[] = [
  ECLIPSE_PAGE,
  {
    href: "/gochar",
    labelKey: "ui.gochar.gochar",
    tabs: [
      { href: "/gochar", labelKey: "ui.gochar.gochar", icon: "route" },
      { href: "/panchanga/graha-vakri", labelKey: "graha_pages.vakri.retrograde", icon: "rotate-ccw" },
      { href: "/panchanga/graha-asta", labelKey: "graha_pages.asta.tab", icon: "eye-off" },
    ],
  },
  elementPage("ui.hubs.tithi_rashi", [["tithi", "contrast"], ["chandra-rashi", "moon-star"]]),
  elementPage("ui.hubs.nakshatra_yoga_karana", [["nakshatra", "star"], ["yoga", "infinity"], ["karana", "layers"]]),
  elementPage("ui.hubs.day_slots", [["choghadiya", "clock-3"], ["hora", "hourglass"], ["lagna", "arrow-up-from-line"]]),
  elementPage("ui.hubs.balam", [["chandrabala", "gauge"], ["tarabala", "sparkle"]]),
  elementPage("ui.hubs.good_times", [["panchaka-rahita", "calendar-check"], ["pushkara", "droplets"]]),
  saitPage("ui.hubs.child_sait", [["bratabandha", "graduation-cap"], ["annaprasan", "baby"]]),
  saitPage("ui.hubs.griha_sait", [["griha-aarambha", "hammer"], ["griha-pravesh", "door-open"]]),
  saitPage("ui.hubs.rudri_agni", [["rudri-jurne", "shell"], ["agni-jurne", "flame"]]),
];

/** The joined page a path is one tab of, if any. */
export const joinedPageOf = (path: string) => JOINED_PAGES.find((p) => p.tabs.some((t) => t.href === path));
/** The link a path is reached by: its joined page's, or itself. */
export const primaryHref = (path: string) => joinedPageOf(path)?.href ?? path;
/** True for a link another link's tabs already cover (menus leave it out). */
export const isJoinedAway = (href: string) => primaryHref(href) !== href;
/** The joined page's name for its one link, or null for any other link. */
export const joinedLabelKey = (href: string) => joinedPageOf(href)?.labelKey ?? null;

const SPAN_ICONS: Record<string, NavIconName> = { tithi: "contrast", nakshatra: "star", yoga: "infinity", karana: "layers", "chandra-rashi": "moon-star" };
const TABLE_ICONS: Record<string, NavIconName> = {
  choghadiya: "clock-3",
  hora: "hourglass",
  lagna: "arrow-up-from-line",
  chandrabala: "gauge",
  tarabala: "sparkle",
  "panchaka-rahita": "calendar-check",
  pushkara: "droplets",
};
const SAIT_ICONS: Record<string, NavIconName> = {
  vivah: "gem",
  bratabandha: "graduation-cap",
  "griha-aarambha": "hammer",
  "griha-pravesh": "door-open",
  "byaparik-pratisthan": "store",
  "rudri-jurne": "shell",
  "agni-jurne": "flame",
  annaprasan: "baby",
};

const elementLinks = (icons: Record<string, NavIconName>): HubLink[] =>
  SITEMAP_ELEMENT_IDS.filter((id) => id in icons && !isJoinedAway(elementHref(id))).map((id) => ({
    href: elementHref(id),
    labelKey: joinedLabelKey(elementHref(id)) ?? `panchanga_elements.${id}.title`,
    icon: icons[id]!,
  }));

export const HUBS: readonly Hub[] = [
  {
    id: "panchanga",
    href: "/hub/panchanga",
    titleKey: "ui.floating_nav.panchanga",
    tabKey: "ui.floating_nav.panchanga",
    icon: "scroll-text",
    sections: [
      {
        id: "today",
        titleKey: "ui.home.today_s_panchanga",
        links: [
          { href: "/panchanga", labelKey: "ui.floating_nav.panchanga", icon: "scroll-text" },
          { href: "/dainikkranti", labelKey: "nav.dainikkranti", icon: "moon" },
        ],
      },
      {
        id: "elements",
        titleKey: "ui.more.panchanga_elements",
        links: [...elementLinks(SPAN_ICONS), { href: "/suryakranti", labelKey: "ui.mobile_drawer_nav.sun_times", icon: "sunrise" }],
      },
      {
        id: "calendar",
        titleKey: "ui.hubs.calendar_cycles",
        links: [
          { href: "/panchanga/year", labelKey: "ui.sitemap_routes.year_wheel", icon: "chart-pie" },
          { href: "/adhik-maas", labelKey: "adhik_page.malamas", icon: "calendar-plus" },
          { href: "/holidays", labelKey: "ui.sitemap_routes.holidays", icon: "calendar-heart" },
          { href: "/gochar", labelKey: "ui.gochar.gochar", icon: "route" },
          { href: "/aakash-gochar", labelKey: "sidebar_nav.items.aakash-gochar.label", icon: "orbit" },
          { href: ECLIPSE_PAGE.href, labelKey: ECLIPSE_PAGE.labelKey, icon: "eclipse" },
        ],
      },
    ],
  },
  {
    id: "jyotish",
    href: "/hub/jyotish",
    titleKey: "sidebar_nav.categories.jyotish",
    tabKey: "ui.hubs.jyotish_tab",
    icon: "sparkles",
    sections: [
      {
        id: "kundali",
        titleKey: "ui.floating_nav.kundali",
        links: [
          { href: "/kundali", labelKey: "nav.jyotish_kundali", icon: "sparkles" },
          { href: "/jyotish/kundali-milan", labelKey: "home_quick.kundali_milan_title", icon: "heart" },
          { href: "/jyotish/rashifal", labelKey: "nav.jyotish_rashifal", icon: "sun" },
        ],
      },
      {
        id: "muhurta",
        titleKey: "ui.hubs.today_muhurta",
        links: [
          { href: "/abhijit-muhurta", labelKey: "ui.sitemap_routes.abhijit", icon: "timer" },
          ...elementLinks(TABLE_ICONS),
          { href: "/panchak-patro", labelKey: "ui.sitemap_routes.panchak", icon: "calendar-x" },
          { href: "/shanti-vidhi", labelKey: "nav.shanti_vidhi", icon: "flower-2" },
        ],
      },
      {
        id: "sait",
        titleKey: "ui.more.ceremony_muhurta",
        links: [
          { href: "/sait", labelKey: "panchanga.tabs.sait", icon: "calendar-heart" },
          ...SITEMAP_SAIT_CATEGORIES.filter((id) => !isJoinedAway(saitHref(id))).map((id) => ({
            href: saitHref(id),
            labelKey: joinedLabelKey(saitHref(id)) ?? `sait.categories.${id}`,
            icon: SAIT_ICONS[id] ?? "calendar-heart",
          })),
        ],
      },
    ],
  },
  {
    id: "tools",
    href: "/hub/tools",
    titleKey: "ui.hubs.tools",
    tabKey: "ui.hubs.tools",
    icon: "compass",
    sections: [
      {
        id: "daily",
        titleKey: "ui.hubs.daily",
        links: [
          { href: "/weather", labelKey: "sidebar_nav.items.weather.label", icon: "cloud-sun" },
          { href: "/places", labelKey: "ui.settings.saved_places", icon: "map-pin" },
          { href: "/account/events", labelKey: "ui.hubs.my_events", icon: "calendar" },
          { href: "/banshabali", labelKey: "nav.banshabali", icon: "network" },
          { href: "/converter", labelKey: "nav.converter", icon: "calendar-sync" },
          { href: "/market", labelKey: "market.title", icon: "chart-column" },
          { href: "/watchlist", labelKey: "market.watchlist", icon: "star" },
          { href: "/playlists", labelKey: "playlists.title", icon: "headphones" },
        ],
      },
      {
        id: "knowledge",
        titleKey: "ui.hubs.knowledge",
        links: [
          { href: "/news", labelKey: "sidebar_nav.items.news.label", icon: "newspaper" },
          { href: "/documents", labelKey: "nav.documents", icon: "book-marked" },
          { href: "/learn", labelKey: "nav.learn", icon: "book-open" },
          { href: "/ritu", labelKey: "sidebar_nav.items.ritu.label", icon: "leaf" },
          { href: "/brahma-mana", labelKey: "sidebar_nav.items.brahma-mana.label", icon: "hourglass" },
          { href: "/vastu", labelKey: "nav.vastu", icon: "compass" },
          { href: "/yantra", labelKey: "nav.yantra", icon: "triangle" },
          { href: "/panchanga/avakahada-chakra", labelKey: "ui.mobile_drawer_nav.avakahada", icon: "grid-3x3" },
        ],
      },
    ],
  },
];

export const isHubId = (id: string): id is HubId => HUBS.some((h) => h.id === id);

/** The hub a page belongs to: the hub page itself, or the card whose page is the longest match. */
export function hubOfPath(path: string): HubId | null {
  const pathname = primaryHref(path);
  let best: { id: HubId; len: number } | null = null;
  for (const hub of HUBS) {
    if (pathname === hub.href) return hub.id;
    for (const link of hub.sections.flatMap((s) => s.links)) {
      const hit = pathname === link.href || pathname.startsWith(`${link.href}/`);
      if (hit && (!best || link.href.length > best.len)) best = { id: hub.id, len: link.href.length };
    }
  }
  return best?.id ?? null;
}

/** Pages with no place or date in their address. */
const NO_SEARCH = new Set([
  "/kundali",
  "/jyotish/kundali-milan",
  "/jyotish/rashifal",
  "/documents",
  "/learn",
  "/vastu",
  "/yantra",
  "/banshabali",
  "/shanti-vidhi",
  "/aakash-gochar",
  "/panchanga/avakahada-chakra",
  "/sait",
  "/places",
  "/account/events",
  "/market",
  "/watchlist",
  "/playlists",
]);

/** The search a hub link carries: the reader's place, and the day/month/year being browsed where the page has one. */
export function hubLinkSearch(href: string, loc: PanchangaLocation, era: CalendarEra, browse?: PatroDayLinkBrowse) {
  return NO_SEARCH.has(href) ? undefined : patroRouteLinkSearch(href, loc, era, browse);
}

/** The link a page lights up: the longest hub link it falls under (`/kundali/12` → `/kundali`). */
export function activeHubHref(path: string): string | null {
  const pathname = primaryHref(path.replace(/\/$/, ""));
  let best: string | null = null;
  for (const link of HUBS.flatMap((h) => h.sections.flatMap((s) => s.links))) {
    const hit = pathname === link.href || pathname.startsWith(`${link.href}/`);
    if (hit && (!best || link.href.length > best.length)) best = link.href;
  }
  return best;
}
