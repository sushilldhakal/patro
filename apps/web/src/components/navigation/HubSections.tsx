import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { usePanchangaLocation } from "@/components/panchanga/use-panchanga-location";
import { useCalendarEra } from "@/hooks/use-calendar-era";
import { useLocale } from "@/i18n/locale";
import { NAV_ICONS } from "@/lib/nav-icons";
import { HUBS, hubLinkSearch, joinedPageOf, type Hub } from "@/lib/nav-hubs";
import { cn } from "@vedic-patro/design-tokens/cn";
import { navMenuClasses as nav } from "@vedic-patro/design-tokens/classes/shell/nav-menu-classes";

/** The search a card or joined tab carries: the reader's place, and the month/year where the page browses one. */
function useHubLinkSearch() {
  const { location } = usePanchangaLocation();
  const era = useCalendarEra();
  return (href: string) => hubLinkSearch(href, location, era);
}

type PanelProps = { hub: Hub; header?: boolean };

/** One category: a header (badge, name, page count, link to its own page), then each section as a grid of cards. */
export function HubPanel({ hub, header = true }: PanelProps) {
  const { t, lang } = useLocale();
  const searchFor = useHubLinkSearch();
  const HubIcon = NAV_ICONS[hub.icon];
  const count = hub.sections.reduce((n, s) => n + s.links.length, 0);
  return (
    <section aria-label={t(hub.titleKey)} className={nav.hubPanel}>
      {header ? (
        <Link to="/hub/$id" params={{ id: hub.id }} className={nav.hubHeader}>
          <span className={nav.hubBadge}>
            <HubIcon size={22} strokeWidth={1.9} aria-hidden />
          </span>
          <span className="min-w-0">
            <span className={cn(nav.hubTitle, "block")}>{t(hub.titleKey)}</span>
            <span className={cn(nav.hubCount, "block")}>
              {new Intl.NumberFormat(lang === "ne" ? "ne-NP" : "en").format(count)} · {t("ui.hubs.all_pages")}
            </span>
          </span>
          <ChevronRight size={20} aria-hidden className={nav.hubChevron} />
        </Link>
      ) : null}
      <div className={nav.hubSections}>
        {hub.sections.map((section) => (
          <div key={section.id}>
            <h3 className={nav.hubSectionTitle}>{t(section.titleKey)}</h3>
            <div className={nav.hubGrid}>
              {section.links.map((link) => {
                const Icon = NAV_ICONS[link.icon];
                return (
                  <Link
                    key={link.href}
                    to={link.href as "/"}
                    search={searchFor(link.href) as never}
                    className={nav.hubCard}
                  >
                    <span className={nav.hubCardIcon}>
                      <Icon size={20} strokeWidth={1.8} aria-hidden />
                    </span>
                    <span className={nav.hubCardLabel}>{t(link.labelKey)}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Every category, one under another: home's links. */
export function HubDirectory({ className }: { className?: string }) {
  return (
    <div className={cn(nav.hubDirectory, className)}>
      {HUBS.map((hub) => (
        <HubPanel key={hub.id} hub={hub} />
      ))}
    </div>
  );
}

/** Tabs under the date header of a page that shares one link with others (lib/nav-hubs JOINED_PAGES). */
export function JoinedPageTabs({ className }: { className?: string }) {
  const { t } = useLocale();
  const pathname = useRouterState({ select: (s) => s.location.pathname }).replace(/\/$/, "");
  const searchFor = useHubLinkSearch();
  const page = joinedPageOf(pathname);
  if (!page) return null;
  return (
    <div role="tablist" aria-label={t(page.labelKey)} className={cn(nav.joinedTabs, className)}>
      {page.tabs.map((tab) => {
        const on = tab.href === pathname;
        const Icon = NAV_ICONS[tab.icon];
        return (
          <Link
            key={tab.href}
            to={tab.href as "/"}
            search={searchFor(tab.href) as never}
            role="tab"
            aria-selected={on}
            className={cn(nav.tab, nav.hubTab, on ? nav.tabOn : nav.tabOff)}
          >
            <Icon size={16} strokeWidth={1.9} aria-hidden className="shrink-0" />
            <span className="truncate">{t(tab.labelKey)}</span>
          </Link>
        );
      })}
    </div>
  );
}
