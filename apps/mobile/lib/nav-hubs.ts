import type { NavIconName } from "@vedic-patro/icons";
import { SITEMAP_ELEMENT_IDS, SITEMAP_SAIT_CATEGORIES } from "@vedic-patro/features/common";
import { elementHref } from "@/lib/element-routes";
import { ECLIPSE_PAGE, isJoinedAway, joinedLabelKey, primaryHref } from "@/lib/joined-pages";

/**
 * The bar's three hubs (after Home): पञ्चाङ्ग, ज्योतिष र मुहूर्त, उपकरण. Each hub page shows a summary card
 * and then these sections of cards. Every page of the app belongs to exactly one hub, so nothing sits
 * "deep inside" a menu any more; the bar marks a hub active on any of its pages.
 */
export type HubId = "panchanga" | "jyotish" | "tools";

/** A card: where it goes, its i18n label key, and its icon (a nav icon, or an Ionicons name). */
export type HubLink = { href: string; labelKey: string; icon?: NavIconName; ion?: string };
export type HubSection = { id: string; titleKey: string; links: HubLink[] };
export type Hub = { id: HubId; href: string; titleKey: string; tabKey: string; icon: NavIconName; sections: HubSection[] };

const element = (id: string, icon: NavIconName): HubLink => ({ href: elementHref(id), labelKey: joinedLabelKey(elementHref(id)) ?? `panchanga_elements.${id}.title`, icon });
const SPAN_IDS = ["tithi", "nakshatra", "yoga", "karana", "chandra-rashi"] as const;
const TABLE_ICONS: Record<string, NavIconName> = {
  choghadiya: "clock-3",
  hora: "hourglass",
  lagna: "arrow-up-from-line",
  chandrabala: "gauge",
  tarabala: "sparkle",
  "panchaka-rahita": "calendar-check",
  pushkara: "droplets",
};
const SPAN_ICONS: Record<string, NavIconName> = {
  tithi: "contrast",
  nakshatra: "star",
  yoga: "infinity",
  karana: "layers",
  "chandra-rashi": "moon-star",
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
          { href: "/panchanga/details", labelKey: "ui.panchanga.panchanga_details", icon: "calendar-days" },
          { href: "/dainikkranti", labelKey: "nav.dainikkranti", icon: "moon" },
        ],
      },
      { id: "elements", titleKey: "ui.more.panchanga_elements", links: SPAN_IDS.filter((id) => !isJoinedAway(elementHref(id))).map((id) => element(id, SPAN_ICONS[id])) },
      {
        id: "calendar",
        titleKey: "ui.hubs.calendar_cycles",
        links: [
          { href: "/panchanga/year", labelKey: "ui.sitemap_routes.year_wheel", icon: "chart-pie" },
          { href: "/suryakranti", labelKey: "ui.mobile_drawer_nav.sun_times", icon: "sunrise" },
          { href: "/adhik-maas", labelKey: "adhik_page.malamas", icon: "calendar-plus" },
          { href: "/ritu", labelKey: "sidebar_nav.items.ritu.label", icon: "leaf" },
          { href: "/brahma-mana", labelKey: "sidebar_nav.items.brahma-mana.label", icon: "hourglass" },
          { href: "/converter", labelKey: "nav.converter", icon: "calendar-sync" },
        ],
      },
      {
        id: "festivals",
        titleKey: "ui.hubs.holidays_festivals",
        links: [{ href: "/holidays", labelKey: "ui.sitemap_routes.holidays", icon: "calendar-heart" }],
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
          { href: "/kundali-milan", labelKey: "home_quick.kundali_milan_title", icon: "heart" },
          { href: "/rashifal", labelKey: "nav.jyotish_rashifal", icon: "sun" },
        ],
      },
      {
        id: "muhurta",
        titleKey: "ui.hubs.today_muhurta",
        links: [
          { href: "/abhijit-muhurta", labelKey: "ui.sitemap_routes.abhijit", icon: "timer" },
          ...SITEMAP_ELEMENT_IDS.filter((id) => id in TABLE_ICONS && !isJoinedAway(elementHref(id))).map((id) => element(id, TABLE_ICONS[id])),
          { href: "/panchak-patro", labelKey: "ui.sitemap_routes.panchak", icon: "calendar-x" },
        ],
      },
      {
        id: "sait",
        titleKey: "ui.more.ceremony_muhurta",
        links: [
          { href: "/sait", labelKey: "panchanga.tabs.sait", icon: "calendar-heart" },
          ...SITEMAP_SAIT_CATEGORIES.map((id) => ({ id, href: id === "vivah" ? "/vivah-sait" : `/sait/${id}` }))
            .filter(({ href }) => !isJoinedAway(href))
            .map(({ id, href }) => ({ href, labelKey: joinedLabelKey(href) ?? `sait.categories.${id}`, icon: SAIT_ICONS[id] })),
          { href: "/shanti-vidhi", labelKey: "nav.shanti_vidhi", icon: "flower-2" },
        ],
      },
      {
        id: "graha",
        titleKey: "sidebar_nav.sections.graha.title",
        links: [
          { href: "/gochar", labelKey: "ui.gochar.gochar", icon: "route" },
          { href: "/aakash-gochar", labelKey: "sidebar_nav.items.aakash-gochar.label", icon: "orbit" },
          { href: ECLIPSE_PAGE.href, labelKey: ECLIPSE_PAGE.labelKey, icon: "eclipse" },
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
          { href: "/places", labelKey: "ui.settings.saved_places", ion: "location-outline" },
          { href: "/account/events", labelKey: "ui.hubs.my_events", ion: "calendar-outline" },
          { href: "/banshabali", labelKey: "nav.banshabali", icon: "network" },
        ],
      },
      {
        id: "market",
        titleKey: "market.title",
        links: [
          { href: "/market", labelKey: "market.title", ion: "stats-chart" },
          { href: "/watchlist", labelKey: "market.watchlist", ion: "star-outline" },
        ],
      },
      {
        id: "knowledge",
        titleKey: "ui.hubs.knowledge",
        links: [
          { href: "/news", labelKey: "sidebar_nav.items.news.label", icon: "newspaper" },
          { href: "/documents", labelKey: "nav.documents", icon: "book-marked" },
          { href: "/learn", labelKey: "nav.learn", icon: "book-open" },
          { href: "/vastu", labelKey: "nav.vastu", icon: "compass" },
          { href: "/yantra", labelKey: "nav.yantra", icon: "triangle" },
          { href: "/panchanga/avakahada-chakra", labelKey: "ui.mobile_drawer_nav.avakahada", icon: "grid-3x3" },
        ],
      },
    ],
  },
];

/** The bar's tabs: Home, then the hubs. */
export const HUB_BAR = [{ href: "/", tabKey: "ui.mobile_bottom_nav.home", icon: "house" as NavIconName }, ...HUBS];

const pathOf = (href: string) => href.split("?")[0];

/** The hub a page belongs to: the hub page itself, or the card whose page is the longest match
 *  (so `/panchanga/surya-grahan` is jyotish's card, not under panchanga's `/panchanga`). */
export function hubOfPath(path: string): HubId | null {
  const pathname = primaryHref(path);
  // A scrip, metal or currency opens from the market.
  if (/^\/(nepse|metals|forex)\//.test(pathname)) return "tools";
  let best: { id: HubId; len: number } | null = null;
  for (const hub of HUBS) {
    if (pathname === hub.href) return hub.id;
    for (const section of hub.sections) {
      for (const link of section.links) {
        const p = pathOf(link.href);
        const hit = pathname === p || pathname.startsWith(`${p}/`);
        if (hit && (!best || p.length > best.len)) best = { id: hub.id, len: p.length };
      }
    }
  }
  return best?.id ?? null;
}

/** Whether a bar tab is the one for this page. */
export function isHubActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/" || pathname === "/index";
  const hub = hubOfPath(pathname);
  return hub !== null && href === `/hub/${hub}`;
}
