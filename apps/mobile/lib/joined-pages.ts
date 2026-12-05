import type { NavIconName } from "@vedic-patro/icons";
import { elementHref } from "@/lib/element-routes";

/** One page with its subjects as tabs: one link leads to it, and each old address opens its own tab. */
export type JoinedPage = { href: string; labelKey: string; tabs: { href: string; labelKey: string; icon: NavIconName }[] };

export const ECLIPSE_PAGE: JoinedPage = {
  href: "/panchanga/surya-grahan",
  labelKey: "ui.hubs.eclipses",
  tabs: [
    { href: "/panchanga/surya-grahan", labelKey: "graha_pages.eclipse_solar.title", icon: "eclipse" },
    { href: "/panchanga/chandra-grahan", labelKey: "graha_pages.eclipse_lunar.title", icon: "sun-moon" },
  ],
};

export const GOCHAR_PAGE: JoinedPage = {
  href: "/gochar",
  labelKey: "ui.gochar.gochar",
  tabs: [
    { href: "/gochar", labelKey: "ui.gochar.gochar", icon: "route" },
    { href: "/panchanga/graha-vakri", labelKey: "graha_pages.vakri.retrograde", icon: "rotate-ccw" },
    { href: "/panchanga/graha-asta", labelKey: "graha_pages.asta.tab", icon: "eye-off" },
  ],
};

const elementPage = (labelKey: string, tabs: [id: string, icon: NavIconName][]): JoinedPage => ({
  href: elementHref(tabs[0]![0]),
  labelKey,
  tabs: tabs.map(([id, icon]) => ({ href: elementHref(id), labelKey: `panchanga_elements.${id}.title`, icon })),
});

export const ELEMENT_PAGES: JoinedPage[] = [
  elementPage("ui.hubs.tithi_rashi", [["tithi", "contrast"], ["chandra-rashi", "moon-star"]]),
  elementPage("ui.hubs.nakshatra_yoga_karana", [["nakshatra", "star"], ["yoga", "infinity"], ["karana", "layers"]]),
  elementPage("ui.hubs.day_slots", [["choghadiya", "clock-3"], ["hora", "hourglass"], ["lagna", "arrow-up-from-line"]]),
  elementPage("ui.hubs.balam", [["chandrabala", "gauge"], ["tarabala", "sparkle"]]),
  elementPage("ui.hubs.good_times", [["panchaka-rahita", "calendar-check"], ["pushkara", "droplets"]]),
];

export const SAIT_PAGES: JoinedPage[] = [
  {
    href: "/sait/bratabandha",
    labelKey: "ui.hubs.child_sait",
    tabs: [
      { href: "/sait/bratabandha", labelKey: "sait.categories.bratabandha", icon: "graduation-cap" },
      { href: "/sait/annaprasan", labelKey: "sait.categories.annaprasan", icon: "baby" },
    ],
  },
  {
    href: "/sait/griha-aarambha",
    labelKey: "ui.hubs.griha_sait",
    tabs: [
      { href: "/sait/griha-aarambha", labelKey: "sait.categories.griha-aarambha", icon: "hammer" },
      { href: "/sait/griha-pravesh", labelKey: "sait.categories.griha-pravesh", icon: "door-open" },
    ],
  },
  {
    href: "/sait/rudri-jurne",
    labelKey: "ui.hubs.rudri_agni",
    tabs: [
      { href: "/sait/rudri-jurne", labelKey: "sait.categories.rudri-jurne", icon: "shell" },
      { href: "/sait/agni-jurne", labelKey: "sait.categories.agni-jurne", icon: "flame" },
    ],
  },
];

const PAGES = [ECLIPSE_PAGE, GOCHAR_PAGE, ...ELEMENT_PAGES, ...SAIT_PAGES];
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
