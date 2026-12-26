import { useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { validTimeZone } from "@vedic-patro/domain/calendar/zoned-time";
import { tFor } from "@vedic-patro/i18n/runtime";
import { BACKDROPS, HOME_STYLES, LOCK_STYLES, PAPERS, type Backdrop, type HomeStyle, type LockStyle, type Paper } from "@/widgets/today-widget-props";
import {
  CARD_LAYOUTS,
  CARD_LOOKS,
  CARD_PARTS,
  CARD_SIZES,
  CARD_WHEN,
  ISLAND_ITEMS,
  ISLAND_MAX,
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
import { WIDGET_SHOW, type WidgetKind, type WidgetShow } from "@/lib/widgets/widget-content";
import { VERSE_TEXTS, type VerseText } from "@/lib/widgets/daily-verse";

/**
 * The widgets' look, picked in Preferences → Appearance → Widgets. Sent with each widget snapshot. `card`: the
 * Panchanga card under the Lock Screen clock (iOS Live Activity), or off, with its text size, layout, parts and
 * when it is up; `left`/`right`: the Dynamic Island's picks in order (the first in `left`, the second and third in
 * `right`; see ISLAND_MAX); `firstCity`/`city2`: the cities'
 * clocks, picked from the reader's saved places (null: see cardPlaces); `todayShow`…: what each Home Screen widget
 * shows, picked in Widget Studio; `verseDoc`: the document whose verses the Lock Screen's verse style shows, one a
 * day in order from its first on `verseFrom` (ISO date), as the verse or its meaning (`verseText`); `looks`: each
 * Home Screen widget's paper and backdrop (missing: auto, paper).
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
  firstCity: CardPlace | null;
  city2: CardPlace | null;
  todayShow: WidgetShow<"today">[];
  monthShow: WidgetShow<"month">[];
  agendaShow: WidgetShow<"agenda">[];
  panchangaShow: WidgetShow<"panchanga">[];
  weatherShow: WidgetShow<"weather">[];
  clockShow: WidgetShow<"clock">[];
  countdownShow: WidgetShow<"countdown">[];
  moonShow: WidgetShow<"moon">[];
  tilesShow: WidgetShow<"tiles">[];
  clocksShow: WidgetShow<"clocks">[];
  /** The Countdown widget's title and day (ISO AD date); "" counts to the next festival or holiday. */
  countTitle: string;
  countDate: string;
  verseDoc: string | null;
  verseFrom: string;
  verseText: VerseText;
  looks: Partial<Record<WidgetKind, WidgetLook>>;
};
export type WidgetLook = { paper: Paper; backdrop: Backdrop };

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
  firstCity: null,
  city2: null,
  todayShow: [...WIDGET_SHOW.today],
  monthShow: [...WIDGET_SHOW.month],
  agendaShow: [...WIDGET_SHOW.agenda],
  panchangaShow: [...WIDGET_SHOW.panchanga],
  weatherShow: [...WIDGET_SHOW.weather],
  clockShow: [...WIDGET_SHOW.clock],
  countdownShow: [...WIDGET_SHOW.countdown],
  moonShow: [...WIDGET_SHOW.moon],
  tilesShow: [...WIDGET_SHOW.tiles],
  clocksShow: [...WIDGET_SHOW.clocks],
  countTitle: "",
  countDate: "",
  verseDoc: null,
  verseFrom: "",
  verseText: "meaning",
  looks: {},
};
const oneOf = <T>(list: readonly T[], v: unknown, fallback: T): T => ((list as readonly unknown[]).includes(v) ? (v as T) : fallback);
const someOf = <T>(list: readonly T[], v: unknown, fallback: T[]): T[] => (Array.isArray(v) ? list.filter((x) => v.includes(x)) : fallback);
/** Dynamic Island picks as stored: known ones in the reader's order, none twice. */
const picksOf = (v: unknown): IslandItem[] => (Array.isArray(v) ? [...new Set(v)].filter((x): x is IslandItem => (ISLAND_ITEMS as readonly unknown[]).includes(x)) : []);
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
  const a = style.firstCity ?? here;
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
      // The island's picks in order: `left` holds the first, `right` the second and third.
      const stored = picksOf([...picksOf(v.left), ...picksOf(v.right)]);
      const picks = (stored.length ? stored : [old.picture === "sky" ? ("sky" as const) : ("moon" as const), old.island === "moon" ? ("lit" as const) : oneOf(["date", "city", "temp", "lagna"] as const, old.island, "date")]).slice(0, ISLAND_MAX);
      current = {
        lock: (LOCK_STYLES as readonly unknown[]).includes(v.lock) ? v.lock! : "date",
        home: (HOME_STYLES as readonly unknown[]).includes(v.home) ? v.home! : "classic",
        card: (CARD_LOOKS as readonly unknown[]).includes(v.card) ? v.card! : (v.card as string | undefined) === "saffron" ? "night" : "off",
        size: oneOf(CARD_SIZES, v.size, "medium"),
        layout: oneOf(CARD_LAYOUTS, v.layout, "panchanga"),
        parts: someOf(CARD_PARTS, v.parts, DEFAULT_PARTS),
        when: oneOf(CARD_WHEN, v.when, "always"),
        watch: someOf(WATCH_WEATHER, v.watch, ["rain"]),
        left: picks.slice(0, 1),
        right: picks.slice(1),
        // Stored as `city` until 2026-12-26, a fixed copy even when the reader picked their own place (Houston stayed
        // after Melbourne became primary): those old copies are not read, so the clock follows the primary place.
        firstCity: placeOf(v.firstCity),
        city2: placeOf(v.city2),
        todayShow: someOf(WIDGET_SHOW.today, v.todayShow, [...WIDGET_SHOW.today]),
        monthShow: someOf(WIDGET_SHOW.month, v.monthShow, [...WIDGET_SHOW.month]),
        agendaShow: someOf(WIDGET_SHOW.agenda, v.agendaShow, [...WIDGET_SHOW.agenda]),
        panchangaShow: someOf(WIDGET_SHOW.panchanga, v.panchangaShow, [...WIDGET_SHOW.panchanga]),
        weatherShow: someOf(WIDGET_SHOW.weather, v.weatherShow, [...WIDGET_SHOW.weather]),
        clockShow: someOf(WIDGET_SHOW.clock, v.clockShow, [...WIDGET_SHOW.clock]),
        countdownShow: someOf(WIDGET_SHOW.countdown, v.countdownShow, [...WIDGET_SHOW.countdown]),
        moonShow: someOf(WIDGET_SHOW.moon, v.moonShow, [...WIDGET_SHOW.moon]),
        tilesShow: someOf(WIDGET_SHOW.tiles, v.tilesShow, [...WIDGET_SHOW.tiles]),
        clocksShow: someOf(WIDGET_SHOW.clocks, v.clocksShow, [...WIDGET_SHOW.clocks]),
        countTitle: typeof v.countTitle === "string" ? v.countTitle.slice(0, 40) : "",
        countDate: typeof v.countDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.countDate) ? v.countDate : "",
        verseDoc: typeof v.verseDoc === "string" && v.verseDoc ? v.verseDoc : null,
        verseFrom: typeof v.verseFrom === "string" ? v.verseFrom : "",
        verseText: oneOf(VERSE_TEXTS, v.verseText, "meaning"),
        looks: Object.fromEntries(
          (Object.keys(WIDGET_SHOW) as WidgetKind[]).flatMap((k) => {
            const l = v.looks?.[k];
            return l ? [[k, { paper: oneOf(PAPERS, l.paper, "auto"), backdrop: oneOf(BACKDROPS, l.backdrop, "paper") }]] : [];
          }),
        ),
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
