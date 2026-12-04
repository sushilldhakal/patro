import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { Platform } from "react-native";
import type { HeaderDateTitleProps } from "@/components/patro-date/HeaderDateTitle";
import { useChromeScope, useChromeValue, useOwnsChrome } from "@/lib/chrome-scope";
import type { PanchangaLocation } from "@/lib/use-panchanga-location";

/** The phone header's first row (home's layout): date badge + year line, and the page's place. */
export type TopBarHeader = HeaderDateTitleProps & {
  /** Null on a page whose dates are the same everywhere (no place button). */
  location: PanchangaLocation | null;
  onLocationChange: (location: PanchangaLocation) => void;
};

/** A page without a date: its name, in the middle of the bar. */
export type TopBarTitle = { title: string; subtitle?: string | null; /** The place button beside the search key. */ place?: boolean };

/** What the top bar draws after the side-menu button, or null. */
export function useTopBarElement(): ReactNode {
  return useChromeValue((scope) => scope.topBar?.element ?? null);
}

/** True when the page asked for its bar to stay put while the page scrolls (PageBackBar). */
export function useTopBarPinned(): boolean {
  return useChromeValue((scope) => scope.topBar?.pinned ?? false);
}

/** The page's first-row title and place, or null (the bar then stays one row). */
export function useTopBarHeader(): TopBarHeader | null {
  return useChromeValue((scope) => scope.topBar?.header ?? null);
}

/** The page's name for the middle of the bar, or null. */
export function useTopBarTitle(): TopBarTitle | null {
  return useChromeValue((scope) => scope.topBar?.title ?? null);
}

type SlotProps = { children: ReactNode; header?: TopBarHeader; pinned?: boolean; title?: TopBarTitle };

function Publish({ children, header, pinned, title }: SlotProps) {
  const scope = useChromeScope();
  const owns = useOwnsChrome();
  const owner = useRef({}).current;

  // Publishes in one task, so a page that re-renders because of its own publish can't loop for ever.
  const burst = useRef(0);

  // Every render: the controls carry the page's state, so the top bar always draws the newest copy.
  useLayoutEffect(() => {
    // shortcut: a publish loop is cut after 20 in a task (React throws at 50, Sentry PATRO-1C); the bar keeps its last copy until the next render. Find the page that loops to remove the cap.
    if (burst.current++ === 0) setTimeout(() => (burst.current = 0), 0);
    if (burst.current > 20) return;
    if (!owns) {
      if (scope.topBar?.owner === owner) {
        scope.topBar = null;
        scope.emit();
      }
      return;
    }
    scope.topBar = { owner, element: children, header, pinned, title };
    scope.emit();
  });

  useEffect(
    () => () => {
      if (scope.topBar?.owner === owner) {
        scope.topBar = null;
        scope.emit();
      }
    },
    [owner, scope],
  );
  return null;
}

/**
 * A page's date controls (the month stepper, the day-and-time picker, the year picker). In the app they
 * live in the top bar — side-menu button, then the date, then the view menu and the account — so the page
 * starts with its content. The web build keeps them in the page.
 */
export function TopBarSlot({ children, header, pinned, title }: SlotProps) {
  if (Platform.OS === "web") return <>{children}</>;
  return <Publish header={header} pinned={pinned} title={title}>{children}</Publish>;
}
