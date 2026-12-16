import { useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { HOME_STYLES, LOCK_STYLES, type HomeStyle, type LockStyle } from "@/widgets/today-widget-props";
import { CARD_LOOKS, type CardLook } from "@/widgets/panchanga-card-props";

/** The widgets' look, picked in Preferences → Appearance → Widgets. Sent with each widget snapshot. `card`: the Panchanga card under the Lock Screen clock (iOS Live Activity), or off. */
export type WidgetStyle = { lock: LockStyle; home: HomeStyle; card: CardLook | "off" };

const KEY = "widgetStyle";
let current: WidgetStyle = { lock: "date", home: "classic", card: "off" };
let loading: Promise<WidgetStyle> | null = null;
const listeners = new Set<() => void>();

export function loadWidgetStyle(): Promise<WidgetStyle> {
  loading ??= AsyncStorage.getItem(KEY)
    .then((raw) => {
      const v = raw ? (JSON.parse(raw) as Partial<WidgetStyle>) : {};
      current = {
        lock: (LOCK_STYLES as readonly unknown[]).includes(v.lock) ? v.lock! : "date",
        home: (HOME_STYLES as readonly unknown[]).includes(v.home) ? v.home! : "classic",
        card: (CARD_LOOKS as readonly unknown[]).includes(v.card) ? v.card! : "off",
      };
      listeners.forEach((fn) => fn());
      return current;
    })
    .catch(() => current);
  return loading;
}

export function setWidgetStyle(next: Partial<WidgetStyle>) {
  current = { ...current, ...next };
  listeners.forEach((fn) => fn());
  void AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => {});
}

function subscribe(fn: () => void) {
  void loadWidgetStyle();
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useWidgetStyle(): WidgetStyle {
  return useSyncExternalStore(subscribe, () => current);
}
