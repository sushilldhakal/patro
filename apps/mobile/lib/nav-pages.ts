import { useMobileNavMenu } from "@vedic-patro/features/common";
import type { PanchangaSidebarItem } from "@vedic-patro/features/panchanga";
import { resolveDrawerIcon, type DrawerIconName } from "@/lib/drawer-icons";
import { elementHref } from "@/lib/element-routes";
import { useLocale } from "@/lib/i18n";
import { HUBS } from "@/lib/nav-hubs";
import { siteLinkHref } from "@/lib/related-page-links";

/** Routes of the shared menu's Main entries, in this app. */
const MAIN_HREF: Record<string, string> = {
  home: "/",
  panchanga: "/panchanga",
  vastu: "/vastu",
  learn: "/learn",
  shanti: "/shanti-vidhi",
  more: "/more",
};

/** Sidebar items whose route in this app differs from the website's `to`. */
const ITEM_HREF: Record<string, string> = {
  "kundali-milan": "/kundali-milan",
  rashifal: "/rashifal",
};

function itemHref(item: PanchangaSidebarItem): string {
  if (item.params?.name) return elementHref(item.params.name);
  if (item.params?.category) return siteLinkHref(`sait:${item.params.category}`);
  return ITEM_HREF[item.id] ?? item.to;
}

/** Every page of the app, once each, for search: label, route and icon. */
export function useNavPages(): { key: string; label: string; href: string; icon: DrawerIconName }[] {
  const menu = useMobileNavMenu();
  const { t } = useLocale();
  const seen = new Set<string>();
  const out: { key: string; label: string; href: string; icon: DrawerIconName }[] = [];
  const add = (key: string, label: string, href: string, icon: DrawerIconName) => {
    if (seen.has(href)) return;
    seen.add(href);
    out.push({ key, label, href, icon });
  };
  const mainLabel = (id: string) => [...menu.main, ...menu.appOnly.mainExtra].find((m) => m.id === id)?.label ?? id;
  for (const category of menu.categories) {
    for (const section of category.sections) {
      for (const { item, label } of section.items) add(item.id, label, itemHref(item), resolveDrawerIcon(section.id, item.id));
    }
  }
  for (const id of ["home", "panchanga", "vastu", "learn", "shanti", "more"]) add(id, mainLabel(id), MAIN_HREF[id]!, resolveDrawerIcon("main", id));
  add("aakash-gochar", menu.appOnly.aakashGochar, "/aakash-gochar", resolveDrawerIcon("graha", "aakash-gochar"));
  add("reminders", menu.appOnly.reminders, "/reminders", resolveDrawerIcon("patro", "reminders"));
  for (const hub of HUBS) {
    for (const link of hub.sections.flatMap((x) => x.links)) add(link.href, t(link.labelKey), link.href, link.icon ?? hub.icon);
  }
  return out;
}
