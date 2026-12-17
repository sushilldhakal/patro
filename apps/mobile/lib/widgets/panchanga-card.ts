import { AppState, Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import { authFetch, fetchWeatherForecast, type LocationParams } from "@vedic-patro/api-client";
import { formatDigits } from "@vedic-patro/domain/calendar/bs-calendar";
import { isoToZoned, shiftDate, zonedToIso } from "@vedic-patro/domain/calendar/event-time";
import { parseUnits, WEATHER_UNITS_KEY } from "@vedic-patro/features/weather";
import { tFor } from "@vedic-patro/i18n/runtime";
import { installationId } from "@/lib/install-analytics";
import { placesStorage } from "@/lib/places-sync";
import type { WidgetStyle } from "@/lib/widgets/widget-style";
import { CARD_CITIES, type CardLook, type PanchangaCardProps } from "@/widgets/panchanga-card-props";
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
  yoga?: LimbChain | null;
  karana?: LimbChain | null;
};

/** A yoga or karana of a day: the one at sunrise and the two after it, times "YYYY-MM-DD HH:MM" in the reader's zone. */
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

type Entry = { at: number; card: PanchangaCardProps };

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
    weekday: p.weekday,
    day: p.day,
    month: p.month,
    year: p.year,
    adDate: p.adDate,
    tithiFull: p.tithiFull || p.tithi,
    tithiUntil: p.tithiUntil,
    moonSymbol: p.moonSymbol,
    sunrise: p.sunrise,
    sunset: p.sunset,
    festival: fest ? `${fest.time} · ${fest.title}` : "",
    island: "date",
    islandText: `${p.month} ${p.day}`,
    islandDetail: p.tithiFull || p.tithi,
    cityFrom: 0,
    limbs: "",
  };
}

type Patch = { at: number; patch: Partial<PanchangaCardProps> };

/** The Dynamic Island's changes over [from, to): city midnights, hourly temperatures or lagnas. */
async function islandPatches(days: CardDay[], style: WidgetStyle, lang: "ne" | "en", zone: string, location: LocationParams | undefined, from: number, to: number): Promise<Patch[]> {
  const en = lang === "en";
  const digits = (s: string | number) => formatDigits(s, lang);
  const until = (iso: string) => tFor(lang, "widgets.until", { time: digits(isoToZoned(iso, zone).time) });
  if (style.island === "city") {
    const city = CARD_CITIES.find((c) => c.id === style.city) ?? CARD_CITIES[0];
    const name = en ? city.en : city.ne;
    const out: Patch[] = [];
    for (let date = isoToZoned(new Date(from).toISOString(), city.tz).date; ; date = shiftDate(date, 1)) {
      const at = midnightIn(date, city.tz);
      if (at >= to) break;
      out.push({ at, patch: { island: "city", islandText: "", islandDetail: name, cityFrom: at } });
    }
    return out;
  }
  if (style.island === "temp") {
    const res = await fetchWeatherForecast(location).catch(() => null);
    const f = res?.forecast as { hourly?: { time?: string[]; temperature_2m?: (number | null)[] }; utc_offset_seconds?: number } | undefined;
    const raw = await Promise.resolve(placesStorage.read(WEATHER_UNITS_KEY)).catch(() => null);
    const fahrenheit = raw ? parseUnits(raw).temp === "f" : false;
    const offset = (f?.utc_offset_seconds ?? 0) * 1000;
    const place = res?.location?.name ?? "";
    const out: Patch[] = [];
    (f?.hourly?.time ?? []).forEach((t, i) => {
      const c = f?.hourly?.temperature_2m?.[i];
      const at = Date.parse(`${t}:00Z`) - offset;
      if (c == null || at < from - HOUR || at >= to) return;
      const deg = Math.round(fahrenheit ? (c * 9) / 5 + 32 : c);
      out.push({ at, patch: { island: "temp", islandText: `${digits(deg)}°`, islandDetail: [place, `${digits(deg)}°${fahrenheit ? "F" : "C"}`].filter(Boolean).join(" · ") } });
    });
    return out;
  }
  if (style.island === "lagna") {
    const out: Patch[] = [];
    for (const d of days) {
      for (const s of d.lagna ?? []) {
        const at = Date.parse(s.start_time ?? "");
        if (!Number.isFinite(at) || at >= to) continue;
        const name = (en ? s.name : (s.name_ne ?? s.name)) ?? "";
        const detail = `${tFor(lang, "widgets.lagna")} ${name}${s.end_time ? ` · ${until(s.end_time)}` : ""}`;
        out.push({ at, patch: { island: "lagna", islandText: name, islandDetail: detail } });
      }
    }
    return out.sort((a, b) => a.at - b.at);
  }
  return [];
}

/** When each yoga (or karana) of `days` begins, from each day's chain; the first is in force from the first day's start. */
function limbTimeline(days: CardDay[], key: "yoga" | "karana", lang: "ne" | "en", zone: string): { at: number; name: string }[] {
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

/** The card's content from now to the end of the last day, one entry per change. */
async function buildEntries(days: CardDay[], style: WidgetStyle, look: CardLook, lang: "ne" | "en", zone: string, location: LocationParams | undefined): Promise<Entry[]> {
  const digits = (s: string | number) => formatDigits(s, lang);
  const untilText = (end: string | null | undefined, fromIso: string) => {
    const [date, time] = (end ?? "").split(" ");
    if (!date || !time) return "";
    const clock = digits(time.slice(0, 5));
    return tFor(lang, "widgets.until", { time: date === fromIso ? clock : `${tFor(lang, "widgets.tomorrow")} ${clock}` });
  };
  // The day's card from midnight; from the tithi's end, the next tithi. A tithi that ends after midnight
  // stays on the next date's card until it ends, not only until midnight.
  const segs: Entry[] = [];
  const withTithi = (card: PanchangaCardProps, from: CardDay, until: string): PanchangaCardProps => {
    const tithiFull = from.props.tithiFull || from.props.tithi;
    return { ...card, tithiFull, islandDetail: tithiFull, moonSymbol: from.props.moonSymbol, tithiUntil: until };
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
  segs.sort((x, y) => x.at - y.at);
  if (segs.length === 0) return [];
  const now = Date.now();
  const to = midnightIn(shiftDate(days.at(-1)!.iso, 1), zone);
  const patches = await islandPatches(days, style, lang, zone, location, Math.min(now, segs[0]!.at), to);
  const lastAt = <T extends { at: number }>(list: T[], t: number) => list.filter((x) => x.at <= t).at(-1);
  const yogas = limbTimeline(days, "yoga", lang, zone);
  const karanas = limbTimeline(days, "karana", lang, zone);
  const limbsAt = (t: number) =>
    [
      [tFor(lang, "widgets.yoga"), lastAt(yogas, t)?.name],
      [tFor(lang, "widgets.karana"), lastAt(karanas, t)?.name],
    ]
      .filter(([, name]) => name)
      .map(([label, name]) => `${label} ${name}`)
      .join(" · ");
  const times = [...new Set([now, ...segs.map((s) => s.at), ...patches.map((p) => p.at), ...yogas.map((p) => p.at), ...karanas.map((p) => p.at)])].filter((t) => t >= now && t < to).sort((a, b) => a - b);
  const out: Entry[] = [];
  for (const t of times) {
    const card = { ...(lastAt(segs, t) ?? segs[0]!).card, ...(lastAt(patches, t)?.patch ?? {}), limbs: limbsAt(t) };
    if (out.length && JSON.stringify(out.at(-1)!.card) === JSON.stringify(card)) continue;
    out.push({ at: t, card });
  }
  return out;
}

/** What the server needs to keep the card up: tokens, when the card started, the content ahead. */
const tokens: { start: string | null; activity: string | null } = { start: null, activity: null };
let serverCard: { off: boolean; entries: Entry[] } | null = null;
let sentBody = "";
async function sync(): Promise<void> {
  if (!serverCard) return;
  try {
    const { id } = await installationId();
    const body = JSON.stringify({
      installation_id: id,
      sandbox: __DEV__,
      start_token: tokens.start,
      activity_token: tokens.activity,
      started_at: cardStartedAt || null,
      off: serverCard.off,
      entries: serverCard.entries.map((e) => ({ at: e.at, props: JSON.stringify(e.card) })),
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
/** The card as it stands now, for the preview in Preferences; null before the first refresh. */
export function previewCard(look: CardLook): PanchangaCardProps | null {
  const e = lastEntries.filter((x) => x.at <= Date.now()).at(-1) ?? lastEntries[0];
  if (e) return { ...e.card, look };
  return lastDays[0] ? baseCard(lastDays[0].props, look) : null;
}

/** When this app session last started the card; 0 = not yet, so an open app renews it once. */
let cardStartedAt = 0;

/** Show the card for now, and give the server the days ahead. */
export async function pushCard(days: CardDay[], style: WidgetStyle, lang: "ne" | "en", zone: string, location: LocationParams | undefined): Promise<void> {
  cardError = null;
  lastDays = days;
  if (Platform.OS !== "ios") return;
  const look = style.card;
  const factory = loadActivity();
  if (!factory) {
    if (look !== "off") cardError = activityLoadError ?? "Live Activities are not in this build";
    return;
  }
  const old = factory.getInstances();
  if (look === "off" || days.length === 0) {
    lastEntries = [];
    serverCard = { off: true, entries: [] };
    tokens.activity = null;
    void sync();
    await Promise.all(old.map((a) => a.end("immediate").catch(() => {})));
    return;
  }
  const entries = await buildEntries(days, style, look, lang, zone, location);
  lastEntries = entries;
  const current = entries[0];
  if (!current) return;
  const staleDate = new Date(entries[1]?.at ?? current.at + 3 * HOUR);
  // Keep the card that is up: update it in place. Only while the app is open, and only when the card is
  // missing or past half of iOS's 8-hour limit, start a fresh one, and end the old ones after it started
  // (ending first and then failing to start, as the app goes to the background, left no card at all).
  const now = Date.now();
  const due = old.length === 0 || now - cardStartedAt > 4 * HOUR;
  let started = false;
  if (due && AppState.currentState === "active") {
    try {
      const fresh = factory.start(current.card, "vedicpatro://", staleDate);
      cardStartedAt = now;
      started = true;
      tokens.activity = null;
      if (fresh) watchToken(fresh);
      await Promise.all(old.map((a) => a.end("immediate").catch(() => {})));
    } catch (e) {
      // With a card still up the update below keeps it; only a missing card is a problem to show.
      if (old.length === 0) cardError = e instanceof Error ? e.message : String(e);
    }
  }
  if (!started) {
    old.forEach(watchToken);
    await Promise.all(old.map((a) => a.update(current.card, staleDate).catch(() => {})));
  }
  serverCard = { off: false, entries };
  await sync();
}
