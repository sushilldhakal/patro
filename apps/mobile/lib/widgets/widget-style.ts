import { useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { validTimeZone } from "@vedic-patro/domain/calendar/zoned-time";
import { tFor } from "@vedic-patro/i18n/runtime";
import { HOME_STYLES, LOCK_STYLES, type HomeStyle, type LockStyle } from "@/widgets/today-widget-props";
import {
  CARD_LAYOUTS,
  CARD_LOOKS,
  CARD_PARTS,
  CARD_SIZES,
  CARD_WHEN,
  ISLAND_PICTURES,
  ISLAND_SHOWS,
  WATCH_WEATHER,
  type CardPlace,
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
 * when it is up; `island`/`picture`: what its Dynamic Island shows; `city`/`city2`: the cities' clocks, picked
 * from the reader's saved places (null: see cardPlaces).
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
  city: CardPlace | null;
  city2: CardPlace | null;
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
  city: null,
  city2: null,
};
const oneOf = <T>(list: readonly T[], v: unknown, fallback: T): T => ((list as readonly unknown[]).includes(v) ? (v as T) : fallback);
const someOf = <T>(list: readonly T[], v: unknown, fallback: T[]): T[] => (Array.isArray(v) ? list.filter((x) => v.includes(x)) : fallback);
const placeOf = (v: unknown): CardPlace | null => {
  const p = v as Partial<CardPlace> | null;
  return p && typeof p === "object" && typeof p.label === "string" && typeof p.tz === "string" ? { label: p.label, tz: p.tz } : null;
};
const KATHMANDU = { key: "ui.settings.card_city_kathmandu", tz: "Asia/Kathmandu" };
const LONDON = { key: "ui.settings.card_city_london", tz: "Europe/London" };

/**
 * The card's two cities. Not picked yet: the first is the app's place (`here`), the second Kathmandu, or London
 * when the first is in Nepal. Names are cut at the first comma ("Clayton, Victoria" → "Clayton") to fit the card.
 */
export function cardPlaces(style: WidgetStyle, here: CardPlace, lang: "ne" | "en"): [CardPlace, CardPlace] {
  const a = style.city ?? here;
  const other = validTimeZone(a.tz) === KATHMANDU.tz ? LONDON : KATHMANDU;
  const b = style.city2 ?? { label: tFor(lang, other.key), tz: other.tz };
  const short = (p: CardPlace) => ({ label: p.label.split(",")[0]!.trim(), tz: validTimeZone(p.tz) });
  return [short(a), short(b)];
}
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
        city: placeOf(v.city),
        city2: placeOf(v.city2),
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
