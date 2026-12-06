import { usePathname, useRouter } from "expo-router";
import { KundaliSidebarSubnav } from "@/components/kundali/KundaliSidebarSubnav";
import type { KundaliSectionId } from "@vedic-patro/features/kundali";
import { parseKundaliProfileId } from "@vedic-patro/domain/jyotish/kundali/kundali-routes";
import { usePanchangaSidebarNav, type PanchangaSidebarItem } from "@vedic-patro/features/panchanga";
import { elementHref } from "@/lib/element-routes";
import { isJoinedAway, joinedLabelKey, primaryHref } from "@/lib/joined-pages";
import { useLocale } from "@/lib/i18n";
import { normalizeMobilePathname } from "@/lib/mobile-nav";
import { scrollPageToTop } from "@/lib/page-scroll";
import { PanchangaSidebarNav as SidebarNav } from "@vedic-patro/ui/kit/panchanga";
import { appPath } from "@/lib/routes";

export type KundaliSectionNavProps = {
  activeId: KundaliSectionId;
  onNavigate: (id: KundaliSectionId) => void;
};

export function sidebarHref(item: PanchangaSidebarItem): string {
  if (item.to === "/panchanga/element/$name" && item.params?.name) return elementHref(item.params.name);
  if (item.to === "/sait/$category" && item.params?.category) {
    return item.params.category === "vivah" ? "/vivah-sait" : `/sait/${item.params.category}`;
  }
  return item.to;
}

function isItemActive(pathname: string, item: PanchangaSidebarItem): boolean {
  if (item.id === "kundali") return pathname === "/kundali" || pathname.startsWith("/kundali/");
  if (item.id === "kundali-milan") return pathname === "/kundali-milan" || pathname === "/jyotish/kundali-milan";
  const href = sidebarHref(item);
  return primaryHref(pathname) === href || pathname.startsWith(`${href}/`);
}

/** Binds the shared sidebar drawing to Expo Router. */
export function PanchangaSidebarNav({
  className,
  compact,
  kundaliSectionNav,
}: {
  className?: string;
  compact?: boolean;
  kundaliSectionNav?: KundaliSectionNavProps;
}) {
  const router = useRouter();
  const { t } = useLocale();
  const pathname = normalizeMobilePathname(usePathname());
  const kundaliProfileId = parseKundaliProfileId(pathname);
  const nav = usePanchangaSidebarNav({
    pathname,
    isActive: (item) => isItemActive(pathname, item),
    withReminders: true,
  });

  return (
    <SidebarNav
      className={className}
      compact={compact}
      title={nav.navTitle}
      label={nav.navAria}
      sections={nav.sections.map((section) => ({
        id: section.id,
        title: section.title,
        expanded: section.expanded,
        hasActive: section.hasActive,
        onToggle: section.toggle,
        items: section.items.filter(({ item }) => !isJoinedAway(sidebarHref(item))).map(({ item, label, blurb, active }) => ({
          id: item.id,
          label: joinedLabelKey(sidebarHref(item)) ? t(joinedLabelKey(sidebarHref(item))!) : label,
          blurb,
          active,
          onPress: () => {
            const href = sidebarHref(item);
            /* On iPad the rail stays up beside the page it opened: pushing that
               page again stacked a second copy, which drew in as a fresh load. */
            if (pathname === href) {
              scrollPageToTop(true);
              return;
            }
            router.push(appPath(href));
          },
          trailing:
            item.id === "kundali" && kundaliProfileId != null && kundaliSectionNav != null ? (
              <KundaliSidebarSubnav activeSectionId={kundaliSectionNav.activeId} onNavigate={kundaliSectionNav.onNavigate} />
            ) : null,
        })),
      }))}
    />
  );
}
