import type { NavIconName } from "@vedic-patro/icons";

/** One page with its subjects as tabs: one link leads to it, and each old address opens its own tab. */
export type JoinedPage = { href: string; labelKey: string; tabs: { href: string; labelKey: string; icon: NavIconName }[] };

type Tabs = [id: string, icon: NavIconName][];

/**
 * The joined pages both apps show, the same cards in the same order. Each app passes its own address
 * for an element page and a sait page (the app opens fixed tables at their own routes).
 */
export function joinedPages(elementHref: (id: string) => string, saitHref: (id: string) => string) {
  const page = (href: (id: string) => string, label: (id: string) => string) => (labelKey: string, tabs: Tabs): JoinedPage => ({
    href: href(tabs[0]![0]),
    labelKey,
    tabs: tabs.map(([id, icon]) => ({ href: href(id), labelKey: label(id), icon })),
  });
  const elementPage = page(elementHref, (id) => `panchanga_elements.${id}.title`);
  const saitPage = page(saitHref, (id) => `sait.categories.${id}`);
  const ECLIPSE_PAGE: JoinedPage = {
    href: "/panchanga/surya-grahan",
    labelKey: "ui.hubs.eclipses",
    tabs: [
      { href: "/panchanga/surya-grahan", labelKey: "graha_pages.eclipse_solar.title", icon: "eclipse" },
      { href: "/panchanga/chandra-grahan", labelKey: "graha_pages.eclipse_lunar.title", icon: "sun-moon" },
    ],
  };
  const GOCHAR_PAGE: JoinedPage = {
    href: "/gochar",
    labelKey: "ui.gochar.gochar",
    tabs: [
      { href: "/gochar", labelKey: "ui.gochar.gochar", icon: "route" },
      { href: "/panchanga/graha-vakri", labelKey: "graha_pages.vakri.retrograde", icon: "rotate-ccw" },
      { href: "/panchanga/graha-asta", labelKey: "graha_pages.asta.tab", icon: "eye-off" },
    ],
  };
  const ELEMENT_PAGES = [
    elementPage("ui.hubs.tithi_rashi", [["tithi", "contrast"], ["chandra-rashi", "moon-star"]]),
    elementPage("ui.hubs.nakshatra_yoga_karana", [["nakshatra", "star"], ["yoga", "infinity"], ["karana", "layers"]]),
    elementPage("ui.hubs.day_slots", [["choghadiya", "clock-3"], ["hora", "hourglass"], ["lagna", "arrow-up-from-line"]]),
    elementPage("ui.hubs.balam", [["chandrabala", "gauge"], ["tarabala", "sparkle"]]),
    elementPage("ui.hubs.good_times", [["panchaka-rahita", "calendar-check"], ["pushkara", "droplets"]]),
  ];
  const SAIT_PAGES = [
    saitPage("ui.hubs.child_sait", [["bratabandha", "graduation-cap"], ["annaprasan", "baby"]]),
    saitPage("ui.hubs.griha_sait", [["griha-aarambha", "hammer"], ["griha-pravesh", "door-open"]]),
    saitPage("ui.hubs.rudri_agni", [["rudri-jurne", "shell"], ["agni-jurne", "flame"]]),
  ];
  return { ECLIPSE_PAGE, GOCHAR_PAGE, ELEMENT_PAGES, SAIT_PAGES, all: [ECLIPSE_PAGE, GOCHAR_PAGE, ...ELEMENT_PAGES, ...SAIT_PAGES] };
}
