import { useSyncExternalStore } from "react";
import { AppState, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { requireOptionalNativeModule } from "expo";
import { authFetch, type LocationParams } from "@vedic-patro/api-client";
import { formatDigits } from "@vedic-patro/domain/calendar/bs-calendar";
import { choghadiya } from "@vedic-patro/domain/panchanga/engine/blocks";
import { choghadiyaTone } from "@vedic-patro/domain/panchanga/choghadiya-display";
import { isoToZoned, shiftDate, zonedToIso } from "@vedic-patro/domain/calendar/event-time";
import { moonLitAt, type WeatherKind } from "@vedic-patro/features/weather";
import { forecastFor, WEATHER_SYMBOL } from "@/lib/widgets/forecast";
import { tFor } from "@vedic-patro/i18n/runtime";
import { installationId } from "@/lib/install-analytics";
import { readStoredLocation } from "@/lib/use-panchanga-location";
import { cardPlaces, type WidgetStyle } from "@/lib/widgets/widget-style";
import { type CardLook, type IslandBit, type IslandItem, type PanchangaCardProps, type WatchWeather } from "@/widgets/panchanga-card-props";
import type { TodayWidgetProps } from "@/widgets/today-widget-props";

/**
 * The Panchanga card under the Lock Screen clock (an iOS Live Activity) and what keeps it up with the
 * app closed. iOS ends a Live Activity after 8 hours and lets only the open app start one locally, so the
 * app sends the server the days of card content ahead and two push tokens: the one that starts a card
 * (push-to-start, iOS 17.2+) and the running card's own. The server (apps/rust card.rs) starts a fresh
 * card before the limit and updates the one that is up as the tithi, lagna or temperature changes.
 */

/** One day of card content: the widget props of that date, when its tithi ends, its lagnas. */
export type CardDay = {
  iso: string;
  props: TodayWidgetProps;
  /** The tithi's end, "YYYY-MM-DD HH:MM" in the reader's zone. */
  tithiEnd?: string | null;
  lagna?: { name?: string; name_ne?: string; start_time?: string; end_time?: string }[] | null;
  nakshatra?: LimbChain | null;
  yoga?: LimbChain | null;
  karana?: LimbChain | null;
  /** Sunrise and sunset, "HH:MM" in the reader's zone. */
  rise?: string | null;
  set?: string | null;
};

/** The reader's own entries ahead (calendar, appointments, tasks), for the card's calendar and task rows. */
export type CardAgendaItem = { at: number; title: string; kind: "event" | "task" | "appointment"; allDay: boolean };

/** A nakshatra, yoga or karana of a day: the one at sunrise and the two after it, times "YYYY-MM-DD HH:MM" in the reader's zone. */
type LimbChain = {
  name?: string | null;
  name_ne?: string | null;
  start?: string | null;
  end?: string | null;
  next?: string | null;
  next_ne?: string | null;
  next_end?: string | null;
  next_next?: string | null;
  next_next_ne?: string | null;
};

/** One change of the card; `card: null` = no card then (weather mode, with nothing coming). */
type Entry = { at: number; card: PanchangaCardProps | null };

const HOUR = 3_600_000;

/** Why the last attempt to show the card failed (iOS's own message), or null. */
let cardError: string | null = null;
export function lastCardError(): string | null {
  return cardError;
}

type Sub = { remove(): void };
type Activity = {
  update(props: PanchangaCardProps, staleDate?: Date): Promise<void>;
  end(policy?: "default" | "immediate"): Promise<void>;
  getId(): string;
  getPushToken(): Promise<string | null>;
  addPushTokenListener(fn: (e: { pushToken: string }) => void): Sub;
};
type ActivityFactory = { start(props: PanchangaCardProps, url?: string, staleDate?: Date): Activity | null; getInstances(): Activity[] };
let activityFactory: ActivityFactory | null | undefined;
let activityLoadError: string | null = null;
export function loadActivity(): ActivityFactory | null {
  if (activityFactory !== undefined) return activityFactory;
  activityFactory = null;
  if (Platform.OS !== "ios" || !requireOptionalNativeModule("ExpoWidgets")) return null;
  try {
    activityFactory = (require("../../widgets/PanchangaActivity") as { default: ActivityFactory }).default; // eslint-disable-line @typescript-eslint/no-require-imports
    const widgets = require("expo-widgets") as { addPushToStartTokenListener?: (fn: (e: { activityPushToStartToken: string }) => void) => Sub }; // eslint-disable-line @typescript-eslint/no-require-imports
    widgets.addPushToStartTokenListener?.((e) => {
      tokens.start = e.activityPushToStartToken;
      void sync();
    });
  } catch (e) {
    activityFactory = null;
    activityLoadError = e instanceof Error ? e.message : String(e);
  }
  return activityFactory;
}

/** 00:00 of `iso` in `zone`, as ms. */
const midnightIn = (iso: string, zone: string) => Date.parse(zonedToIso(iso, "00:00", zone));
/** "YYYY-MM-DD HH:MM" in `zone`, as ms. */
const localMs = (stamp: string, zone: string) => {
  const [date, time] = stamp.split(" ");
  return date && time ? Date.parse(zonedToIso(date, time.slice(0, 5), zone)) : NaN;
};

function baseCard(p: TodayWidgetProps, look: CardLook): PanchangaCardProps {
  const fest = p.upcoming[0];
  return {
    look,
    size: "medium",
    layout: "panchanga",
    weekday: p.weekday,
    day: p.day,
    month: p.month,
    year: p.year,
    adDate: p.adDate,
    tithiFull: p.tithiFull || p.tithi,
    tithiUntil: p.tithiUntil,
    tithiOn: true,
    moonSymbol: p.moonSymbol,
    sunrise: p.sunrise,
    sunset: p.sunset,
    festival: fest ? `${fest.time} · ${fest.title}` : "",
    dayFrom: 0,
    dayTo: 0,
    dayStart: "",
    dayEnd: "",
    dayNight: false,
    event: "",
    task: "",
    weather: "",
    weatherIcon: "",
    cityA: "",
    cityAFrom: 0,
    cityAWide: false,
    cityB: "",
    cityBFrom: 0,
    cityBWide: false,
    islandDetail: "",
    islandSymbol: "",
    limbs: "",
  };
}

/** The weather kinds each "watch for" choice covers. */
const WATCH_KINDS: Record<WatchWeather, WeatherKind[]> = { rain: ["drizzle", "rain", "showers"], snow: ["snow"], storm: ["thunder"], fog: ["fog"] };

/** When each yoga (or karana) of `days` begins, from each day's chain; the first is in force from the first day's start. */
function limbTimeline(days: CardDay[], key: "nakshatra" | "yoga" | "karana", lang: "ne" | "en", zone: string): { at: number; name: string }[] {
  const pick = (en?: string | null, ne?: string | null) => (lang === "en" ? en : (ne ?? en)) ?? "";
  const out: { at: number; name: string }[] = [];
  days.forEach((d, i) => {
    const l = d[key];
    if (!l) return;
    const startAt = i === 0 ? midnightIn(d.iso, zone) : l.start ? localMs(l.start, zone) : NaN;
    const points = [
      { at: startAt, name: pick(l.name, l.name_ne) },
      { at: l.end ? localMs(l.end, zone) : NaN, name: pick(l.next, l.next_ne) },
      { at: l.next_end ? localMs(l.next_end, zone) : NaN, name: pick(l.next_next, l.next_next_ne) },
    ];
    for (const p of points) if (Number.isFinite(p.at) && p.name) out.push(p);
  });
  return out.sort((a, b) => a.at - b.at);
}

const lastAt = <T extends { at: number }>(list: T[], t: number) => list.filter((x) => x.at <= t).at(-1);

/**
 * The card's content from the last change up to now through the end of the last day, one entry per change: the
 * tithi, yoga and karana, sunrise and sunset, the reader's entries, the weather hour, the cities' midnights, the
 * Dynamic Island's value, and (weather mode) when the chosen weather comes and goes.
 */
async function buildEntries(
  days: CardDay[],
  agenda: CardAgendaItem[],
  style: WidgetStyle,
  look: CardLook,
  lang: "ne" | "en",
  zone: string,
  location: LocationParams | undefined,
): Promise<Entry[]> {
  const en = lang === "en";
  const digits = (s: string | number) => formatDigits(s, lang);
  const dateOf = (ms: number, tz = zone) => isoToZoned(new Date(ms).toISOString(), tz).date;
  const clockAt = (ms: number) => digits(isoToZoned(new Date(ms).toISOString(), zone).time);
  const untilText = (end: string | null | undefined, fromIso: string) => {
    const [date, time] = (end ?? "").split(" ");
    if (!date || !time) return "";
    const clock = digits(time.slice(0, 5));
    return tFor(lang, "widgets.until", { time: date === fromIso ? clock : `${tFor(lang, "widgets.tomorrow")} ${clock}` });
  };
  // The day's card from midnight; from the tithi's end, the next tithi. A tithi that ends after midnight
  // stays on the next date's card until it ends, not only until midnight.
  const segs: { at: number; card: PanchangaCardProps }[] = [];
  const withTithi = (card: PanchangaCardProps, from: CardDay, until: string): PanchangaCardProps => {
    const tithiFull = from.props.tithiFull || from.props.tithi;
    return { ...card, tithiFull, moonSymbol: from.props.moonSymbol, tithiUntil: until };
  };
  days.forEach((d, i) => {
    const start = midnightIn(d.iso, zone);
    const own = baseCard(d.props, look);
    const prev = days[i - 1];
    const prevEnd = prev?.tithiEnd ? localMs(prev.tithiEnd, zone) : NaN;
    if (prev && prevEnd > start) {
      segs.push({ at: start, card: withTithi(own, prev, untilText(prev.tithiEnd, d.iso)) });
      segs.push({ at: prevEnd, card: own });
    } else {
      segs.push({ at: start, card: own });
    }
    const next = days[i + 1];
    const end = d.tithiEnd ? localMs(d.tithiEnd, zone) : NaN;
    if (next && end > start && end < midnightIn(next.iso, zone)) {
      segs.push({ at: end, card: withTithi(own, next, untilText(next.tithiEnd, d.iso)) });
    }
  });
  if (segs.length === 0) return [];
  segs.sort((x, y) => x.at - y.at);
  const from = segs[0]!.at;
  const to = midnightIn(shiftDate(days.at(-1)!.iso, 1), zone);
  const parts = new Set(style.parts);
  const island = new Set<IslandItem>([...style.left, ...style.right]);

  // Sunrise and sunset: the daylight bar, and the island's Sun by day.
  // Each carries its day's weekday (0 = Sunday): the night after a sunset keeps that day's choghadiya.
  const weekday = (iso: string) => new Date(`${iso}T12:00:00Z`).getUTCDay();
  const sun = days
    .flatMap((d) => [
      { at: d.rise ? localMs(`${d.iso} ${d.rise}`, zone) : NaN, up: true, vaara: weekday(d.iso) },
      { at: d.set ? localMs(`${d.iso} ${d.set}`, zone) : NaN, up: false, vaara: weekday(d.iso) },
    ])
    .filter((x) => Number.isFinite(x.at))
    .sort((a, b) => a.at - b.at);
  // Between midnight and the first sunrise the night bar starts at the evening before, a day before the first sunset
  // (a minute or two off), which the days from today do not hold.
  const firstSet = sun.find((x) => !x.up);
  if (firstSet) sun.unshift({ at: firstSet.at - 86_400_000, up: false, vaara: (firstSet.vaara + 6) % 7 });
  const isDay = (t: number) => lastAt(sun, t)?.up ?? true;

  // The weather: the row, the island and the weather mode share one forecast.
  const wx = island.has("temp") || parts.has("weather") || style.when === "weather" ? await forecastFor(location) : null;
  const hours = (wx?.hours ?? []).filter((h) => h.at >= from - HOUR && h.at < to);
  const deg = (c: number | null | undefined) => (c == null ? "" : `${digits(Math.round(wx?.fahrenheit ? (c * 9) / 5 + 32 : c))}°`);
  const watched = new Set(style.watch.flatMap((w) => WATCH_KINDS[w]));
  const due = hours.filter((h) => watched.has(h.kind));
  const showing = (t: number) => style.when !== "weather" || due.some((h) => t >= h.at - 3 * HOUR && t < h.at + HOUR);

  // Nakshatra, yoga and karana: the expanded Dynamic Island shows them always, the card's line when picked.
  const nakshatras = limbTimeline(days, "nakshatra", lang, zone);
  const yogas = limbTimeline(days, "yoga", lang, zone);
  const karanas = limbTimeline(days, "karana", lang, zone);
  const nakshatraAt = (t: number) => {
    const cur = lastAt(nakshatras, t);
    if (!cur) return "";
    const end = nakshatras.find((x) => x.at > t && x.name !== cur.name)?.at;
    const when = end ? (dateOf(end) === dateOf(t) ? clockAt(end) : `${tFor(lang, "widgets.tomorrow")} ${clockAt(end)}`) : "";
    return [`${tFor(lang, "widgets.nakshatra")} ${cur.name}`, when ? tFor(lang, "widgets.until", { time: when }) : ""].filter(Boolean).join(" · ");
  };
  const limbsAt = (t: number) =>
    [
      [tFor(lang, "widgets.yoga"), lastAt(yogas, t)?.name],
      [tFor(lang, "widgets.karana"), lastAt(karanas, t)?.name],
    ]
      .filter(([, name]) => name)
      .map(([label, name]) => `${label} ${name}`)
      .join(" · ");

  // The reader's next entry and next task, within two days.
  const nextOf = (kinds: CardAgendaItem["kind"][], t: number) => {
    const item = agenda.filter((a) => kinds.includes(a.kind) && (a.allDay ? dateOf(a.at) >= dateOf(t) : a.at > t) && a.at < t + 2 * 86_400_000).sort((a, b) => a.at - b.at)[0];
    if (!item) return "";
    const today = dateOf(t);
    const day = dateOf(item.at) === today ? "" : tFor(lang, "widgets.tomorrow");
    const when = item.allDay ? day || tFor(lang, "widgets.today") : [day, clockAt(item.at)].filter(Boolean).join(" ");
    return `${when} · ${item.title}`;
  };
  const agendaPoints = agenda.flatMap((a) => (a.allDay ? [midnightIn(shiftDate(dateOf(a.at), 1), zone)] : [a.at]));

  // Cities: the card can only run a timer, which shows seconds (iOS draws them "--" on the Lock Screen) and drops
  // the hour under one hour. So each clock counts up from a 12-hour mark, always 1:00 to 12:59, the card clips
  // the seconds (to "H:MM" or, from 10 o'clock, "HH:MM"); the mark moves at 1:00 and 13:00 in that city and the
  // width at 10:00 and 22:00.
  const usesCities = style.layout === "cities" || island.has("city");
  const here = usesCities ? await readStoredLocation().catch(() => null) : null;
  const [cityA, cityB] = cardPlaces(style, { label: here?.label ?? "", tz: zone }, lang);
  const clockOf = (tz: string, t: number) => {
    const [h = 0, m = 0] = isoToZoned(new Date(t).toISOString(), tz).time.split(":").map(Number);
    const h12 = h % 12 || 12;
    // Zone offsets are whole minutes, so the local seconds are the UTC ones.
    // Room for "HH:MM" also when no server push will move the card to its 10:00 entry (no push token, as on
    // 1.2.4): the timer runs on by itself and "10:38" was cut to "10:3".
    return { from: t - (t % 60_000) - (h12 * 60 + m) * 60_000, wide: h12 >= 10 || tokens.start === null };
  };
  const clockMarks = (tz: string) => {
    const out: number[] = [];
    for (let date = dateOf(from, tz); midnightIn(date, tz) < to; date = shiftDate(date, 1)) {
      for (const hm of ["01:00", "10:00", "13:00", "22:00"]) {
        const at = Date.parse(zonedToIso(date, hm, tz));
        if (at > from && at < to) out.push(at);
      }
    }
    return out;
  };

  // Lagna spans and the Moon's lit share for the island.
  const lagnas = island.has("lagna") ? days.flatMap((d) => (d.lagna ?? []).map((l) => ({ ...l, at: Date.parse(l.start_time ?? "") }))).filter((l) => Number.isFinite(l.at)).sort((a, b) => a.at - b.at) : [];
  const moonPoints: number[] = [];
  if (island.has("lit")) for (let t = Math.floor(from / (3 * HOUR)) * 3 * HOUR; t < to; t += 3 * HOUR) moonPoints.push(t);

  const cardAt = (t: number, always = false): PanchangaCardProps | null => {
    if (!always && !showing(t)) return null;
    const c: PanchangaCardProps = {
      ...(lastAt(segs, t) ?? segs[0]!).card,
      size: style.size,
      layout: style.layout,
      tithiOn: parts.has("tithi"),
      limbsOn: parts.has("limbs"),
      festivalOn: parts.has("festival"),
      daylightOn: parts.has("daylight"),
    };
    c.limbs = limbsAt(t);
    c.nakshatra = nakshatraAt(t);
    const star = lastAt(nakshatras, t)?.name;
    c.angas = [star ? `${tFor(lang, "widgets.nakshatra")} ${star}` : "", c.limbs].filter(Boolean).join(" · ");
    const day = isDay(t);
    const a = lastAt(sun, t);
    const b = sun.find((x) => x.at > t);
    if (a && b) {
      // The span's eight choghadiya are equal parts of it, so only their order and tones matter (any day length).
      const chogha = choghadiya(30, a.vaara)
        .filter((s) => s.phase === (a.up ? "day" : "night"))
        .map((s) => ({ good: "g", bad: "b", neutral: "n" })[choghadiyaTone(s.name_ne, s.bad)])
        .join("");
      Object.assign(c, { dayFrom: a.at, dayTo: b.at, dayStart: clockAt(a.at), dayEnd: clockAt(b.at), dayNight: !a.up, chogha });
    }
    if (parts.has("calendar")) c.event = nextOf(["event", "appointment"], t);
    if (parts.has("tasks")) c.task = nextOf(["task"], t);
    const hour = lastAt(hours, t);
    if (parts.has("weather") && hour) {
      const span = wx?.days.get(hour.date);
      // The icon shows the sky; the words name it only when there is room (no festival beside it).
      const temps = [deg(hour.c), span ? `${deg(span.max)}/${deg(span.min)}` : ""].filter(Boolean).join(" · ");
      c.weather = c.festivalOn && c.festival ? temps : `${tFor(lang, `weather.kind.${hour.kind}`)} · ${temps}`;
      c.weatherIcon = WEATHER_SYMBOL[hour.kind][day ? 0 : 1];
    }
    if (style.layout === "cities") {
      const [a, b] = [clockOf(cityA.tz, t), clockOf(cityB.tz, t)];
      Object.assign(c, { cityA: cityA.label, cityAFrom: a.from, cityAWide: a.wide, cityB: cityB.label, cityBFrom: b.from, cityBWide: b.wide });
    }
    // The Dynamic Island: each side's picks in order; held, a line for the picked lagna, weather and city.
    const lagna = lastAt(lagnas, t);
    const lagnaName = lagna ? ((en ? lagna.name : (lagna.name_ne ?? lagna.name)) ?? "") : "";
    const pick = (item: IslandItem): IslandBit | null => {
      const k = item;
      if (k === "moon") return { k, sym: c.moonSymbol };
      if (k === "sky") return { k, sym: day ? "sun.max.fill" : c.moonSymbol };
      if (k === "date") return { k, text: `${c.month} ${c.day}` };
      if (k === "city") return { k, ...clockOf(cityA.tz, t), label: cityA.label };
      if (k === "temp") return hour ? { k, sym: WEATHER_SYMBOL[hour.kind][day ? 0 : 1], text: deg(hour.c) } : null;
      if (k === "lit") return { k, sym: c.moonSymbol, text: `${digits(Math.round(moonLitAt(t) * 100))}%` };
      return lagnaName ? { k, text: lagnaName } : null;
    };
    // Each pick with its name, shown under it when the island is held.
    const bit = (item: IslandItem): IslandBit | null => {
      const b = pick(item);
      return b ? { label: tFor(lang, `ui.settings.island_${item}`), ...b } : null;
    };
    c.islandLeft = style.left.map(bit).filter((x): x is IslandBit => x != null);
    c.islandRight = style.right.map(bit).filter((x): x is IslandBit => x != null);
    c.islandSymbol = [...style.left, ...style.right].find((i) => i === "moon" || i === "sky") === "sky" && day ? "sun.max.fill" : c.moonSymbol;
    c.islandDetail = [
      island.has("lagna") && lagnaName ? `${tFor(lang, "widgets.lagna")} ${lagnaName}${lagna?.end_time ? ` · ${tFor(lang, "widgets.until", { time: clockAt(Date.parse(lagna.end_time)) })}` : ""}` : "",
      island.has("temp") && hour ? [wx?.place, `${deg(hour.c)}${wx?.fahrenheit ? "F" : "C"}`, tFor(lang, `weather.kind.${hour.kind}`)].filter(Boolean).join(" · ") : "",
      island.has("city") ? cityA.label : "",
    ]
      .filter(Boolean)
      .join(" · ");
    return c;
  };

  const points = [
    ...segs.map((x) => x.at),
    ...sun.map((x) => x.at),
    ...(parts.has("weather") || island.has("temp") ? hours.map((h) => h.at) : []),
    ...due.flatMap((h) => [h.at - 3 * HOUR, h.at + HOUR]),
    ...nakshatras.map((x) => x.at),
    ...yogas.map((x) => x.at),
    ...karanas.map((x) => x.at),
    ...(parts.has("calendar") || parts.has("tasks") ? agendaPoints : []),
    ...(usesCities ? [...clockMarks(cityA.tz), ...(style.layout === "cities" ? clockMarks(cityB.tz) : [])] : []),
    ...lagnas.map((l) => l.at),
    ...moonPoints,
  ].filter((t) => t >= from && t < to);
  // Start at the last change before now (not now itself), so the same content sends the same body.
  const now = Date.now();
  const start = Math.max(from, ...points.filter((t) => t <= now));
  const times = [...new Set([start, ...points.filter((t) => t > start)])].sort((a, b) => a - b);
  // Weather mode with none of the chosen weather this week: the preview still shows the card, picks and all.
  nowCard = cardAt(now, true);
  const out: Entry[] = [];
  for (const t of times) {
    const card = cardAt(t);
    if (out.length && JSON.stringify(out.at(-1)!.card) === JSON.stringify(card)) continue;
    out.push({ at: t, card });
  }
  return out;
}

/** What the server needs to keep the card up: tokens, when the card started, the content ahead. */
const tokens: { start: string | null; activity: string | null } = { start: null, activity: null };
let serverCard: { off: boolean; entries: Entry[] } | null = null;
let sentBody = "";

const CARD_KEY = "card.key";
// Readable after the first unlock since boot: the background refresh also signs its sync with it.
const CARD_KEY_ACCESS = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };

/**
 * This phone's secret for its card: the server binds the card to it, so an install id alone cannot
 * write on it. Kept in the Keychain / Keystore like the sign-in tokens; builds before 2026-12-20 kept
 * it in plain AsyncStorage, so a key found there moves over (the server's card is bound to it).
 */
async function cardKey(): Promise<string> {
  const stored = await SecureStore.getItemAsync(CARD_KEY, CARD_KEY_ACCESS);
  if (stored) return stored;
  const old = await AsyncStorage.getItem("card:key");
  const key = old ?? `${Crypto.randomUUID()}${Crypto.randomUUID()}`;
  await SecureStore.setItemAsync(CARD_KEY, key, CARD_KEY_ACCESS);
  if (old) await AsyncStorage.removeItem("card:key");
  return key;
}

async function sync(): Promise<void> {
  if (!serverCard) return;
  try {
    const { id } = await installationId();
    const body = JSON.stringify({
      installation_id: id,
      key: await cardKey(),
      sandbox: __DEV__,
      start_token: tokens.start,
      activity_token: tokens.activity,
      started_at: cardStartedAt || null,
      off: serverCard.off,
      entries: serverCard.entries.map((e) => ({ at: e.at, props: e.card ? JSON.stringify(e.card) : "" })),
    });
    if (body === sentBody) return;
    await authFetch("/v1/card/sync", { method: "POST", body });
    sentBody = body;
  } catch {
    /* offline: the next refresh sends it */
  }
}

/** Learns the running card's push token (a card the server started too) and tells the server. */
const watched = new Set<string>();
function watchToken(a: Activity) {
  const id = a.getId();
  if (watched.has(id)) return;
  watched.add(id);
  a.addPushTokenListener((e) => {
    tokens.activity = e.pushToken;
    void sync();
  });
  void a.getPushToken().then((t) => {
    if (t && t !== tokens.activity) {
      tokens.activity = t;
      void sync();
    }
  }).catch(() => {});
}

let lastDays: CardDay[] = [];
let lastEntries: Entry[] = [];
/** The card at the last build, shown or not (the preview's fallback in weather mode). */
let nowCard: PanchangaCardProps | null = null;
/** Bumped after each build, so the preview redraws as soon as a new setting's card is ready. */
let built = 0;
const builtListeners = new Set<() => void>();
function setEntries(entries: Entry[]) {
  lastEntries = entries;
  built += 1;
  builtListeners.forEach((fn) => fn());
}
export function useCardBuilt(): number {
  return useSyncExternalStore(
    (fn) => {
      builtListeners.add(fn);
      return () => builtListeners.delete(fn);
    },
    () => built,
  );
}
/** The card as it stands now, for the preview in Preferences; null before the first refresh. Pass `useCardBuilt()`'s
 *  count as `build`: the React Compiler caches this call on its arguments, so without it the preview never redraws. */
export function previewCard(look: CardLook, build: number): PanchangaCardProps | null {
  void build;
  // In weather mode with no weather now, the card as it will look when it comes.
  const shown = lastEntries.filter((x) => x.card);
  const e = shown.filter((x) => x.at <= Date.now()).at(-1) ?? shown[0];
  const card = e?.card ?? nowCard;
  if (card) return { ...card, look };
  return lastDays[0] ? baseCard(lastDays[0].props, look) : null;
}

/** When this app session last started the card; 0 = not yet, so an open app renews it once. */
let cardStartedAt = 0;

/** The refresh in progress; the next waits for it. */
let pushing: Promise<void> = Promise.resolve();

/**
 * Show the card for now, and give the server the days ahead. One refresh at a time: two at once (one before the
 * location is known, one after) each found no card, each started one, and the phone showed two cards for two places.
 */
export function pushCard(...args: Parameters<typeof pushCardNow>): Promise<void> {
  const run = pushing.then(() => pushCardNow(...args));
  pushing = run.catch(() => {});
  return run;
}

async function pushCardNow(
  days: CardDay[],
  agenda: CardAgendaItem[],
  style: WidgetStyle,
  lang: "ne" | "en",
  zone: string,
  location: LocationParams | undefined,
): Promise<void> {
  cardError = null;
  lastDays = days;
  if (!lastEntries.length) setEntries([]); // the preview shows the day's base card while the rest is built
  if (Platform.OS !== "ios") return;
  const look = style.card;
  const factory = loadActivity();
  if (!factory) {
    if (look !== "off") cardError = activityLoadError ?? "Live Activities are not in this build";
    // Still built, so the settings page's preview shows the picked look and rows.
    setEntries(days.length ? await buildEntries(days, agenda, style, look === "off" ? "night" : look, lang, zone, location) : []);
    return;
  }
  let old = factory.getInstances();
  if (look === "off" || days.length === 0) {
    // Built anyway, so the preview shows the picked rows before the card is turned on.
    setEntries(days.length ? await buildEntries(days, agenda, style, "night", lang, zone, location) : []);
    serverCard = { off: true, entries: [] };
    tokens.activity = null;
    void sync();
    await Promise.all(old.map((a) => a.end("immediate").catch(() => {})));
    return;
  }
  const entries = await buildEntries(days, agenda, style, look, lang, zone, location);
  setEntries(entries);
  const current = entries[0];
  if (!current) return;
  serverCard = { off: false, entries };
  if (!current.card) {
    // Weather mode with no weather coming: no card until it does (the server starts it then).
    cardStartedAt = 0;
    tokens.activity = null;
    await Promise.all(old.map((a) => a.end("immediate").catch(() => {})));
    await sync();
    return;
  }
  const card = current.card;
  const staleDate = new Date(entries[1]?.at ?? current.at + 3 * HOUR);
  // Keep the card that is up: update it in place. Only while the app is open, and only when the card is
  // missing or past half of iOS's 8-hour limit, start a fresh one, and end the old ones after it started
  // (ending first and then failing to start, as the app goes to the background, left no card at all).
  const now = Date.now();
  const due = old.length === 0 || now - cardStartedAt > 4 * HOUR;
  let started = false;
  if (due && AppState.currentState === "active") {
    try {
      const fresh = factory.start(card, "vedicpatro://", staleDate);
      cardStartedAt = now;
      started = true;
      tokens.activity = null;
      if (fresh) watchToken(fresh);
      // Every other card ends, not only the ones up before: one card on the Lock Screen, whatever started the rest.
      const keep = fresh?.getId();
      const others = factory.getInstances().filter((a) => a.getId() !== keep);
      await Promise.all(others.map((a) => a.end("immediate").catch(() => {})));
    } catch (e) {
      // With a card still up the update below keeps it; only a missing card is a problem to show.
      if (old.length === 0) cardError = e instanceof Error ? e.message : String(e);
    }
  }
  if (!started) {
    // Two or more up (an earlier build started them): keep one, end the rest; the update below sets its content.
    const extra = old.slice(0, -1);
    if (extra.length) await Promise.all(extra.map((a) => a.end("immediate").catch(() => {})));
    old = old.slice(-1);
    old.forEach(watchToken);
    await Promise.all(old.map((a) => a.update(card, staleDate).catch(() => {})));
  }
  await sync();
}
