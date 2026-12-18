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
  ISLAND_ITEMS,
  ISLAND_MAX,
  ISLAND_SIDE_MAX,
  WATCH_WEATHER,
  type CardPlace,
  type CardLayout,
  type CardLook,
  type CardPart,
  type CardSize,
  type CardWhen,
  type IslandItem,
  type WatchWeather,
} from "@/widgets/panchanga-card-props";
import { WIDGET_SHOW, type WidgetShow } from "@/lib/widgets/widget-content";
import { VERSE_TEXTS, type VerseText } from "@/lib/widgets/daily-verse";

/**
 * The widgets' look, picked in Preferences → Appearance → Widgets. Sent with each widget snapshot. `card`: the
 * Panchanga card under the Lock Screen clock (iOS Live Activity), or off, with its text size, layout, parts and
 * when it is up; `left`/`right`: what its Dynamic Island shows each side of the camera; `city`/`city2`: the cities'
 * clocks, picked from the reader's saved places (null: see cardPlaces); `todayShow`…: what each Home Screen widget
 * shows, picked in Widget Studio; `verseDoc`: the document whose verses the Lock Screen's verse style shows, one a
 * day in order from its first on `verseFrom` (ISO date), as the verse or its meaning (`verseText`).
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
  left: IslandItem[];
  right: IslandItem[];
  city: CardPlace | null;
  city2: CardPlace | null;
  todayShow: WidgetShow<"today">[];
  monthShow: WidgetShow<"month">[];
  agendaShow: WidgetShow<"agenda">[];
  panchangaShow: WidgetShow<"panchanga">[];
  verseDoc: string | null;
  verseFrom: string;
  verseText: VerseText;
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
  left: ["moon"],
  right: ["date"],
  city: null,
  city2: null,
  todayShow: [...WIDGET_SHOW.today],
  monthShow: [...WIDGET_SHOW.month],
  agendaShow: [...WIDGET_SHOW.agenda],
  panchangaShow: [...WIDGET_SHOW.panchanga],
  verseDoc: null,
  verseFrom: "",
  verseText: "meaning",
};
const oneOf = <T>(list: readonly T[], v: unknown, fallback: T): T => ((list as readonly unknown[]).includes(v) ? (v as T) : fallback);
const someOf = <T>(list: readonly T[], v: unknown, fallback: T[]): T[] => (Array.isArray(v) ? list.filter((x) => v.includes(x)) : fallback);
/** A side of the Dynamic Island as stored: known picks in the reader's order, none twice, at most two. */
const sideOf = (v: unknown, fallback: IslandItem[]): IslandItem[] => {
  const picks = Array.isArray(v) ? [...new Set(v)].filter((x): x is IslandItem => (ISLAND_ITEMS as readonly unknown[]).includes(x)) : [];
  return (picks.length ? picks : fallback).slice(0, ISLAND_SIDE_MAX);
};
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
      // Before the two sides: one picture (left) and one value (right).
      const old = v as { picture?: unknown; island?: unknown };
      const left = sideOf(v.left, [old.picture === "sky" ? "sky" : "moon"]);
      const right = sideOf(v.right, [old.island === "moon" ? "lit" : oneOf(["date", "city", "temp", "lagna"] as const, old.island, "date")]).filter((x) => !left.includes(x));
      current = {
        lock: (LOCK_STYLES as readonly unknown[]).includes(v.lock) ? v.lock! : "date",
        home: (HOME_STYLES as readonly unknown[]).includes(v.home) ? v.home! : "classic",
        card: (CARD_LOOKS as readonly unknown[]).includes(v.card) ? v.card! : (v.card as string | undefined) === "saffron" ? "night" : "off",
        size: oneOf(CARD_SIZES, v.size, "medium"),
        layout: oneOf(CARD_LAYOUTS, v.layout, "panchanga"),
        parts: someOf(CARD_PARTS, v.parts, DEFAULT_PARTS),
        when: oneOf(CARD_WHEN, v.when, "always"),
        watch: someOf(WATCH_WEATHER, v.watch, ["rain"]),
        left,
        right: (right.length ? right : left.includes("date") ? ["lagna" as const] : ["date" as const]).slice(0, ISLAND_MAX - left.length),
        city: placeOf(v.city),
        city2: placeOf(v.city2),
        todayShow: someOf(WIDGET_SHOW.today, v.todayShow, [...WIDGET_SHOW.today]),
        monthShow: someOf(WIDGET_SHOW.month, v.monthShow, [...WIDGET_SHOW.month]),
        agendaShow: someOf(WIDGET_SHOW.agenda, v.agendaShow, [...WIDGET_SHOW.agenda]),
        panchangaShow: someOf(WIDGET_SHOW.panchanga, v.panchangaShow, [...WIDGET_SHOW.panchanga]),
        verseDoc: typeof v.verseDoc === "string" && v.verseDoc ? v.verseDoc : null,
        verseFrom: typeof v.verseFrom === "string" ? v.verseFrom : "",
        verseText: oneOf(VERSE_TEXTS, v.verseText, "meaning"),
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
