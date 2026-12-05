import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useLocale } from "@/i18n/locale";
import { preloadAllPanchangaRoutes, preloadPanchangaRoute } from "@/lib/panchanga-route-preload";
import { KundaliSidebarSubnav, parseKundaliSectionFromHash } from "@/components/panchanga/KundaliSidebarSubnav";
import { parseKundaliProfileId } from "@vedic-patro/domain/jyotish/kundali/kundali-routes";
import { parseEraFromUrl } from "@vedic-patro/domain/calendar/era";
import { locationSearchFingerprint, sameLocationParams, searchToLocation, validateLocationSearch } from "@/lib/url-state";
import type { CalendarEra } from "@/lib/patro-era";
import { usePanchangaLocation } from "@/components/panchanga/use-panchanga-location";
import { HUBS, activeHubHref, hubLinkSearch } from "@/lib/nav-hubs";
import { PanchangaSidebarNav as SidebarNav } from "@vedic-patro/ui/kit/panchanga";

/** Binds the shared sidebar drawing to TanStack Router, prefetch, and the location search. */
export function PanchangaSidebarNav({ className }: { className?: string }) {
  const { lang, t } = useLocale();
  const { location, setLocation } = usePanchangaLocation();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const rawSearch = useRouterState({ select: (s) => s.location.search as Record<string, unknown> });
  const validatedLocationSearch = useMemo(() => validateLocationSearch(rawSearch), [rawSearch]);
  const urlLocation = useMemo(() => searchToLocation(validatedLocationSearch), [validatedLocationSearch]);
  const locationForLinks = urlLocation ?? location;
  const seenUrlLocationRef = useRef<string | null>(null);

  useEffect(() => {
    const fp = locationSearchFingerprint(validatedLocationSearch);
    const prev = seenUrlLocationRef.current;
    seenUrlLocationRef.current = fp;
    if (prev !== null && fp === prev) return;
    if (!urlLocation) return;
    if (!sameLocationParams(urlLocation.params, location.params)) setLocation(urlLocation);
  }, [validatedLocationSearch, urlLocation, location, setLocation]);

  const hash = useRouterState({ select: (s) => s.location.hash });
  // Links carry the era and the day/month/year being browsed.
  const browse = parseEraFromUrl(rawSearch, lang === "en" ? "en" : "ne");
  // A joined page's other tabs light up its one link (lib/nav-hubs).
  const activeHref = activeHubHref(pathname);
  const activeHub = HUBS.find((h) => h.sections.some((sec) => sec.links.some((l) => l.href === activeHref)))?.id;
  // The category holding the page is open; the reader flips any category open or shut.
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(() => new Set());
  const isOpen = (id: string) => (id === (activeHub ?? "panchanga")) !== flipped.has(id);
  const toggle = (id: string) =>
    setFlipped((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const kundaliProfileId = parseKundaliProfileId(pathname);
  const kundaliSectionId = parseKundaliSectionFromHash(hash);

  useEffect(() => {
    const run = () => preloadAllPanchangaRoutes();
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const id = window.requestIdleCallback(run);
      return () => window.cancelIdleCallback(id);
    }
    const id = globalThis.setTimeout(run, 400);
    return () => globalThis.clearTimeout(id);
  }, []);

  return (
    <SidebarNav
      className={className}
      title={t("ui.hubs.all_pages")}
      label={t("ui.hubs.all_pages")}
      sections={HUBS.map((hub) => {
        const expanded = isOpen(hub.id);
        return {
          id: hub.id,
          title: t(hub.titleKey),
          expanded,
          hasActive: hub.id === activeHub,
          onToggle: () => toggle(hub.id),
          items: expanded
            ? hub.sections.flatMap((section) => section.links).map((link) => ({
                id: link.href,
                label: t(link.labelKey),
                active: link.href === activeHref,
                onPrefetch: () => preloadPanchangaRoute(link.href),
                renderLink: ({ className: linkClass, onPrefetch, children }) => (
                  <Link
                    to={link.href as "/"}
                    search={hubLinkSearch(link.href, locationForLinks, browse.era as CalendarEra, { year: browse.year, month: browse.month }) as never}
                    onMouseEnter={onPrefetch}
                    onFocus={onPrefetch}
                    className={linkClass}
                  >
                    {children}
                  </Link>
                ),
                trailing:
                  link.href === "/kundali" && kundaliProfileId != null ? (
                    <KundaliSidebarSubnav profileId={kundaliProfileId} activeSectionId={kundaliSectionId} />
                  ) : null,
              }))
            : [],
        };
      })}
    />
  );
}
