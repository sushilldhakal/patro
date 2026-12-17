import { useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { HOME_STYLES, LOCK_STYLES, type HomeStyle, type LockStyle } from "@/widgets/today-widget-props";
import {
  CARD_CITIES,
  CARD_LAYOUTS,
  CARD_LOOKS,
  CARD_PARTS,
  CARD_SIZES,
  CARD_WHEN,
  ISLAND_PICTURES,
  ISLAND_SHOWS,
  WATCH_WEATHER,
  type CardCityId,
  type CardLayout,
  type CardLook,
  type CardPart,
  type CardSize,
  type CardWhen,
  type IslandPicture,
  type IslandShow,
  type WatchWeather,
} from "@/widgets/panchanga-card-props";

/**
 * The widgets' look, picked in Preferences → Appearance → Widgets. Sent with each widget snapshot. `card`: the
 * Panchanga card under the Lock Screen clock (iOS Live Activity), or off, with its text size, layout, parts and
 * when it is up; `island`/`picture`: what its Dynamic Island shows; `city`/`city2`: the cities' clocks.
 */
export type WidgetStyle = {
  lock: LockStyle;
  home: HomeStyle;
  card: CardLook | "off";
  size: CardSize;
  layout: CardLayout;
  parts: CardPart[];
  when: CardWhen;
  watch: WatchWeather[];
  island: IslandShow;
  picture: IslandPicture;
  city: CardCityId;
  city2: CardCityId;
};

const KEY = "widgetStyle";
const DEFAULT_PARTS: CardPart[] = ["tithi", "limbs", "daylight", "festival"];
let current: WidgetStyle = {
  lock: "date",
  home: "classic",
  card: "off",
  size: "medium",
  layout: "panchanga",
  parts: DEFAULT_PARTS,
  when: "always",
  watch: ["rain"],
  island: "date",
  picture: "moon",
  city: "kathmandu",
  city2: "london",
};
const oneOf = <T>(list: readonly T[], v: unknown, fallback: T): T => ((list as readonly unknown[]).includes(v) ? (v as T) : fallback);
const someOf = <T>(list: readonly T[], v: unknown, fallback: T[]): T[] => (Array.isArray(v) ? list.filter((x) => v.includes(x)) : fallback);
const cityOf = (v: unknown, fallback: CardCityId) => (CARD_CITIES.some((c) => c.id === v) ? (v as CardCityId) : fallback);
let loading: Promise<WidgetStyle> | null = null;
const listeners = new Set<() => void>();

export function loadWidgetStyle(): Promise<WidgetStyle> {
  loading ??= AsyncStorage.getItem(KEY)
    .then((raw) => {
      const v = raw ? (JSON.parse(raw) as Partial<WidgetStyle>) : {};
      current = {
        lock: (LOCK_STYLES as readonly unknown[]).includes(v.lock) ? v.lock! : "date",
        home: (HOME_STYLES as readonly unknown[]).includes(v.home) ? v.home! : "classic",
        card: (CARD_LOOKS as readonly unknown[]).includes(v.card) ? v.card! : (v.card as string | undefined) === "saffron" ? "night" : "off",
        size: oneOf(CARD_SIZES, v.size, "medium"),
        layout: oneOf(CARD_LAYOUTS, v.layout, "panchanga"),
        parts: someOf(CARD_PARTS, v.parts, DEFAULT_PARTS),
        when: oneOf(CARD_WHEN, v.when, "always"),
        watch: someOf(WATCH_WEATHER, v.watch, ["rain"]),
        island: oneOf(ISLAND_SHOWS, v.island, "date"),
        picture: oneOf(ISLAND_PICTURES, v.picture, "moon"),
        city: cityOf(v.city, "kathmandu"),
        city2: cityOf(v.city2, "london"),
      };
      listeners.forEach((fn) => fn());
      return current;
    })
    .catch(() => current);
  // The style as it is now: a pick after the first load changes `current`, not what `loading` resolved to.
  return loading.then(() => current);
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
