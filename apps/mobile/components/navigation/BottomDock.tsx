import { useSyncExternalStore, type ReactNode } from "react";
import { View } from "react-native";

/**
 * Something a page keeps at the foot of the screen, just above the floating tab bar (rashifal's
 * rashi wheel). The page's own content sits inside a scroll, so it cannot pin anything to the
 * screen itself: it hands the element to the chrome (PageChrome), which draws it over the page
 * and under the tab bar. Only the focused page's element shows.
 */
let current: { owner: object; element: ReactNode } | null = null;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

/** Where the chrome draws the focused page's dock: edge to edge at the screen's foot. */
export function BottomDockHost() {
  const element = useSyncExternalStore(subscribe, () => current?.element ?? null, () => null);
  if (!element) return null;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}>
      {element}
    </View>
  );
}
