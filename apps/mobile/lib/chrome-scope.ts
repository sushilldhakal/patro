import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useIsFocused } from "expo-router";
import { useRoute } from "expo-router/react-navigation";
import { makeMutable } from "react-native-reanimated";
import type { PageViewSection } from "@/lib/page-view-menu";
import type { TopBarHeader, TopBarTitle } from "@/components/navigation/TopBarSlot";

/**
 * What one top bar (AppHeader) shows: the page's slot, its view choices and its scroll. Each pushed
 * page, and the tabs together, have their own, so a page under a swipe back is drawn with its own
 * header instead of the header of the page sliding off it.
 */
export type ChromeScope = {
  /** Route key of the page that last had focus in this scope. */
  scene: string | null;
  /** The default scope, for pages with no bar of their own to keep (account, the iPhone Duo): follows focus. */
  shared: boolean;
  topBar: { owner: object; element: ReactNode; header?: TopBarHeader; pinned?: boolean; title?: TopBarTitle } | null;
  views: Map<object, { order: number; sections: PageViewSection[] }>;
  mergedViews: PageViewSection[] | null;
  overlayPages: number;
  overlayRows: number;
  /** Shared values only, so worklets can capture it. */
  sv: ReturnType<typeof createScrollValues>;
  emit: () => void;
  subscribe: (fn: () => void) => () => void;
};

function createScrollValues() {
  return {
    /** The focused page's scroll offset, clamped to its range. */
    y: makeMutable(0),
    /** 0..1: how far the pinned second row has slid in (animated). */
    shown: makeMutable(0),
    /** Height of the first row (it scrolls away) and of both rows, measured by AppHeader. */
    row1H: makeMutable(0),
    rowsH: makeMutable(0),
    /** Height of a bottom row that never scrolls away (a page's tab bar), 0 without one. */
    pinnedH: makeMutable(0),
    anchor: makeMutable(0),
    last: makeMutable(0),
    pinned: makeMutable(false),
  };
}

export function createChromeScope(shared = false): ChromeScope {
  const listeners = new Set<() => void>();
  return {
    scene: null,
    shared,
    topBar: null,
    views: new Map(),
    mergedViews: null,
    overlayPages: 0,
    overlayRows: 0,
    sv: createScrollValues(),
    emit: () => listeners.forEach((fn) => fn()),
    subscribe: (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
  };
}

const ChromeScopeContext = createContext<ChromeScope>(createChromeScope(true));
export const ChromeScopeProvider = ChromeScopeContext.Provider;

export function useChromeScope(): ChromeScope {
  return useContext(ChromeScopeContext);
}

export function useChromeValue<T>(select: (scope: ChromeScope) => T): T {
  const scope = useChromeScope();
  const read = () => select(scope);
  return useSyncExternalStore(scope.subscribe, read, read);
}

/**
 * True while this page owns its top bar: it is focused, or it is only covered by a page with a bar of
 * its own. Another page of the same scope (the next tab, a nested push) taking over ends it.
 */
export function useOwnsChrome(): boolean {
  const scope = useChromeScope();
  const focused = useIsFocused();
  const { key } = useRoute();
  const isScene = useChromeValue((s) => !s.shared && s.scene === key);
  useEffect(() => {
    if (!focused || scope.shared || scope.scene === key) return;
    scope.scene = key;
    scope.emit();
  }, [focused, scope, key]);
  return focused || isScene;
}
