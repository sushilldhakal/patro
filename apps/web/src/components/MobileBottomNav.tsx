import { Fragment, useLayoutEffect, useRef, type RefObject } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutGrid, type LucideIcon } from "lucide-react";
import { requestOpenMenu } from "@/lib/menu-request";
import { HUBS, hubOfPath } from "@/lib/nav-hubs";
import { cn } from "@vedic-patro/design-tokens/cn";
import { useLocale, bilingualText } from "@/i18n/locale";
import { NAV_ICONS, featureIcon } from "@/lib/nav-icons";
import { shellClasses } from "@vedic-patro/design-tokens/classes/shell-classes";
import { useNavCompact } from "@/hooks/use-nav-compact";

import { tFor } from "@vedic-patro/i18n/runtime";
type Tab = {
  to: string;
  icon: LucideIcon;
  ne: string;
  en: string;
  /** Whether this tab is the active section for a given pathname. */
  match: (pathname: string) => boolean;
};

/** More goes before this tab: the middle of Home · Panchanga · More · Jyotish · Tools. */
const MORE_AT = 2;

// Home, then the app's three page categories (lib/nav-hubs), as in the app's floating bar.
const TABS: Tab[] = [
  { to: "/", icon: featureIcon("home"), get ne() { return tFor("ne", "ui.mobile_bottom_nav.home"); }, get en() { return tFor("en", "ui.mobile_bottom_nav.home"); }, match: (p) => p === "/" },
  ...HUBS.map((hub): Tab => ({
    to: hub.href,
    icon: NAV_ICONS[hub.icon],
    get ne() { return tFor("ne", hub.tabKey); },
    get en() { return tFor("en", hub.tabKey); },
    match: (p) => hubOfPath(p.replace(/\/$/, "")) === hub.id,
  })),
];

/**
 * Floating bottom navigation for small screens (< lg / 1024px), shown whenever
 * the desktop nav collapses into the hamburger menu so users can reach the main
 * sections without opening the drawer. Hidden at lg and up. Scrolling down folds it to its icons in a
 * narrower pill (useNavCompact); scrolling back up unfolds it.
 */
export function MobileBottomNav() {
  const { lang } = useLocale();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const compact = useNavCompact();
  const barRef = useRef<HTMLDivElement>(null);
  useNavTopVariable(barRef);
  const itemClass = (active: boolean) =>
    cn(
      "flex flex-col",
      shellClasses.navItemMotion,
      compact && shellClasses.navItemCompact,
      shellClasses.navItem,
      shellClasses.navLabel,
      active ? cn(shellClasses.navItemActive, shellClasses.navLabelActive) : cn(shellClasses.navLabelIdle, "hover:text-foreground"),
    );
  // leading-normal + no overflow clip so Devanagari vowel marks aren't cut off; folds to nothing while compact.
  const label = (text: string) => (
    <span aria-hidden={compact || undefined} className={cn(shellClasses.navLabelFold, compact ? shellClasses.navLabelFolded : shellClasses.navLabelOpen)}>
      <span className="min-h-0 overflow-hidden whitespace-nowrap leading-normal">{text}</span>
    </span>
  );

  return (
    <nav
      aria-label={tFor(lang, "ui.mobile_bottom_nav.primary_navigation")}
      className={cn(shellClasses.navOuter, "fixed inset-x-0 bottom-0 z-50 pb-[max(0.5rem,env(safe-area-inset-bottom))] pointer-events-none lg:hidden")}
    >
      <div
        ref={barRef}
        data-compact={compact || undefined}
        className={cn(
          "pointer-events-auto mx-auto flex shadow-[0_6px_24px_-8px_rgba(0,0,0,0.35)] backdrop-blur-md",
          shellClasses.navBar,
          shellClasses.navBarMotion,
          compact && shellClasses.navBarCompact,
        )}
      >
        {TABS.map(({ to, icon: Icon, ne, en, match }, i) => {
          const active = match(pathname);
          return (
            <Fragment key={to}>
              {/* As in the app: More sits in the middle of the bar and opens the menu. */}
              {i === MORE_AT ? (
                <button
                  type="button"
                  onClick={requestOpenMenu}
                  aria-label={compact ? tFor(lang, "ui.more.more") : undefined}
                  className={itemClass(false)}
                >
                  <LayoutGrid className="size-5 shrink-0" />
                  {label(tFor(lang, "ui.more.more"))}
                </button>
              ) : null}
              <Link
                to={to}
                aria-current={active ? "page" : undefined}
                aria-label={compact ? bilingualText(lang, ne, en) : undefined}
                className={itemClass(active)}
              >
                <Icon className="size-5 shrink-0" />
                {label(bilingualText(lang, ne, en))}
              </Link>
            </Fragment>
          );
        })}
      </div>
    </nav>
  );
}

/**
 * Writes how far the floating bar's top edge is from the bottom of the window to
 * `--bottom-nav-top` on <html>, so things docked above it (the documents audio player) sit
 * right on it with no gap: the bar folds shorter on scroll and rides the iPhone safe area,
 * so a fixed offset left a strip of page between them. Follows the fold as it animates.
 */
function useNavTopVariable(barRef: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const root = document.documentElement;
    let frame = 0;
    const write = () => {
      frame = 0;
      const top = bar.getBoundingClientRect().top;
      // Hidden (lg and up): nothing to sit on.
      if (bar.offsetParent === null || top <= 0) root.style.removeProperty("--bottom-nav-top");
      else root.style.setProperty("--bottom-nav-top", `${Math.max(0, window.innerHeight - top)}px`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(write);
    };
    write();
    const observer = new ResizeObserver(schedule);
    observer.observe(bar);
    window.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    // The fold animates max-width / padding; follow it to the end.
    bar.addEventListener("transitionrun", schedule);
    bar.addEventListener("transitionend", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
      bar.removeEventListener("transitionrun", schedule);
      bar.removeEventListener("transitionend", schedule);
      root.style.removeProperty("--bottom-nav-top");
    };
  }, [barRef]);
}
