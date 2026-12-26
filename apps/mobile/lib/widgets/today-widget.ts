import { useSyncExternalStore } from "react";
import { AppState, Platform } from "react-native";
import { calculationKey } from "@vedic-patro/domain/calendar/calculation-system";
import {
  fetchHolidays,
  fetchPanchanga,
  fetchPatroMonth,
  type Holiday,
  type LocationParams,
  type PanchangaDay,
  type PatroDay,
} from "@vedic-patro/api-client";
import { getSunrise, getSunset } from "@vedic-patro/read-models/panchanga/panchanga-format";
import {
  AD_MONTHS_SHORT,
  AD_MONTHS_SHORT_NE,
  BS_MONTH_NAMES,
  BS_MONTHS_NE,
  WEEKDAYS_EN,
  WEEKDAYS_NE,
  WEEKDAYS_SHORT,
  WEEKDAYS_SHORT_NE,
  bsFromCivilIso,
  formatDigits,
} from "@vedic-patro/domain/calendar/bs-calendar";
import { buildDayTimePicks, type DayTimePick } from "@vedic-patro/features/events";
import { tFor } from "@vedic-patro/i18n/runtime";
import { requireOptionalNativeModule } from "expo";
import { occurrences } from "@/lib/events/alerts";
import type { CalendarEvent } from "@/lib/events/api";
import { isoToZoned, shiftDate, todayIn, zonedToIso } from "@vedic-patro/domain/calendar/event-time";
import type { TodayWidgetProps, WidgetCell, WidgetDay, WidgetItem, WidgetClock, WidgetMoon, WidgetVerse } from "@/widgets/today-widget-props";
import { elongationAt, moonLitAt, nextPrincipalPhase } from "@vedic-patro/features/weather";
import { dailyVerses } from "@/lib/widgets/daily-verse";
import { loadStoredLocation } from "@/lib/use-panchanga-location";
import { cardPlaces, loadWidgetStyle, setWidgetStyle, type WidgetStyle } from "@/lib/widgets/widget-style";
import { validTimeZone } from "@vedic-patro/domain/calendar/zoned-time";
import type { CardPlace } from "@/widgets/panchanga-card-props";
import { shapeFor, type WidgetKind } from "@/lib/widgets/widget-content";
import { loadActivity, pushCard, type CardAgendaItem, type CardDay } from "@/lib/widgets/panchanga-card";
import { forecastFor, widgetWeather, type Forecast } from "@/lib/widgets/forecast";
import { countFor, setFestivalsAhead, type Festival } from "@/lib/widgets/countdown";

type Entry = { date: Date; props: TodayWidgetProps };
type Widget = { updateSnapshot(props: TodayWidgetProps): void; updateTimeline?(entries: Entry[]): void };
const widgets: Record<string, Widget | null | undefined> = {};

/**
 * A widget, loaded only when this build has expo-widgets' native module. A top-level import would
 * throw in builds made before the widget was added (app updates reach those too). A build that does
 * not list a widget kind simply never draws it; registering its layout there is harmless.
 */
type WidgetName = "TodayWidget" | "MonthWidget" | "AgendaWidget" | "PanchangaWidget" | "WeatherWidget" | "ClockWidget" | "VerseWidget" | "CountdownWidget" | "MoonWidget" | "TilesWidget" | "ClocksWidget" | "StatusWidget" | "TwoCityWidget" | "HourLineWidget";
/** Each widget and the picks (Widget Studio) its content follows; the verse widget reads the Today picks' props. */
const KIND_OF: Record<WidgetName, WidgetKind> = {
  TodayWidget: "today",
  MonthWidget: "month",
  AgendaWidget: "agenda",
  PanchangaWidget: "panchanga",
  WeatherWidget: "weather",
  ClockWidget: "clock",
  VerseWidget: "today",
  CountdownWidget: "countdown",
  MoonWidget: "moon",
  TilesWidget: "tiles",
  ClocksWidget: "clocks",
  StatusWidget: "clocks",
  TwoCityWidget: "clocks",
  HourLineWidget: "clock",
};
/** Widgets that get an entry every hour (the clock's mark, the Sun's place, that hour's weather). */
const HOURLY = new Set<WidgetName>(["WeatherWidget", "ClockWidget", "TilesWidget", "ClocksWidget", "StatusWidget", "TwoCityWidget", "HourLineWidget"]);
const NAMES = Object.keys(KIND_OF) as WidgetName[];
function load(name: WidgetName): Widget | null {
  if (widgets[name] !== undefined) return widgets[name]!;
  widgets[name] = null;
  if (Platform.OS === "web" || !requireOptionalNativeModule("ExpoWidgets")) return null;
  try {
    /* eslint-disable @typescript-eslint/no-require-imports */
    const mod =
      name === "TodayWidget"
        ? require("../../widgets/TodayWidget")
        : name === "MonthWidget"
          ? require("../../widgets/MonthWidget")
          : name === "AgendaWidget"
            ? require("../../widgets/AgendaWidget")
            : name === "PanchangaWidget"
              ? require("../../widgets/PanchangaWidget")
              : name === "WeatherWidget"
                ? require("../../widgets/WeatherWidget")
                : name === "ClockWidget"
                  ? require("../../widgets/ClockWidget")
                  : name === "VerseWidget"
                    ? require("../../widgets/VerseWidget")
                    : name === "MoonWidget"
                      ? require("../../widgets/MoonWidget")
                      : name === "TilesWidget"
                        ? require("../../widgets/TilesWidget")
                        : name === "ClocksWidget"
                          ? require("../../widgets/ClocksWidget")
                          : name === "StatusWidget"
                            ? require("../../widgets/StatusWidget")
                            : name === "TwoCityWidget"
                              ? require("../../widgets/TwoCityWidget")
                              : name === "HourLineWidget"
                                ? require("../../widgets/HourLineWidget")
                                : require("../../widgets/CountdownWidget");
    /* eslint-enable @typescript-eslint/no-require-imports */
    widgets[name] = (mod as { default: Widget }).default;
  } catch {
    widgets[name] = null;
  }
  return widgets[name]!;
}

/** First letter of a Devanagari word with its vowel signs: "सोम" → "सो". */
function firstSyllable(word: string): string {
  const chars = [...word];
  let out = chars[0] ?? "";
  for (let i = 1; i < chars.length; i += 1) {
    const c = chars[i]!.codePointAt(0)!;
    const isMark = (c >= 0x0900 && c <= 0x0903) || (c >= 0x093a && c <= 0x094f) || (c >= 0x0951 && c <= 0x0957);
    if (!isMark || c === 0x094d) break;
    out += chars[i];
  }
  return out;
}

const kindOf = (e: CalendarEvent): WidgetItem["kind"] => (e.kind === "task" || e.kind === "appointment" ? e.kind : "event");
const dayAt = (days: PatroDay[], iso: string) => days.find((d) => (d.ad_date ?? d.date) === iso);
const festivalNames = (d: PatroDay | undefined): string[] =>
  (d?.festivals ?? [])
    .map((f) => (typeof f === "string" ? f : (f.name_ne ?? f.name ?? f.name_en ?? "")))
    .filter(Boolean);

function holidayOn(holidays: Holiday[], iso: string): Holiday | undefined {
  return holidays.find((h) => h.is_public_holiday !== false && h.start_date <= iso && (h.end_date ?? h.start_date) >= iso);
}

type Built = {
  today: string;
  months: PatroDay[];
  holidays: Holiday[];
  /** Every शुभ / अशुभ window of the fetched panchanga days, by its own wall-clock date. */
  windows: { kind: "shubh" | "ashubh"; pick: DayTimePick }[];
  /** The panchanga of each fetched date (yesterday to the day after tomorrow). */
  panchanga: Record<string, PanchangaRow>;
};

type Limb = { name?: string | null; name_ne?: string | null; end?: string | null; start?: unknown; next?: unknown; next_ne?: unknown; next_end?: unknown; next_next?: unknown; next_next_ne?: unknown };
const str = (v: unknown) => (typeof v === "string" ? v : null);
/** A nakshatra, yoga or karana with the two after it, for the Lock Screen card's change points. */
const chainOf = (l?: Limb) =>
  l ? { name: l.name, name_ne: l.name_ne, start: str(l.start), end: l.end, next: str(l.next), next_ne: str(l.next_ne), next_end: str(l.next_end), next_next: str(l.next_next), next_next_ne: str(l.next_next_ne) } : null;
/** The Lock Screen card's days: the server keeps it up from these while the app is closed. */
const CARD_DAYS = 7;
/** The fields of `/panchanga/{date}` the widgets read. */
type PanchangaRow = {
  tithi?: Limb;
  nakshatra?: Limb;
  yoga?: Limb;
  karana?: Limb;
  paksha?: string | null;
  paksha_ne?: string | null;
  chandra_rashi?: string | null;
  chandra_rashi_ne?: string | null;
  moon?: { rise?: string | null; set?: string | null };
  ritu?: string | null;
  ritu_ne?: string | null;
  lagna_spans?: CardDay["lagna"];
  /** Sunrise and sunset at the reader's place (the month calendar's are Kathmandu's). */
  rise?: string;
  set?: string;
};
/** A located `/panchanga/{date}` day as the widgets keep it, with its sunrise and sunset read out. */
const asRow = (p: PanchangaDay): PanchangaRow => ({ ...(p as PanchangaRow), rise: getSunrise(p), set: getSunset(p) });

const TITHI_ORDER = ["prati", "dwi", "tri", "chatur", "panch", "shash", "sapt", "asht", "nav", "dash", "ekad", "dwad", "trayo", "chaturd"];
/** 1–30 from the tithi's English name and the paksha (शुक्ल 1–15, कृष्ण 16–30); null if unknown. */
function tithiNumber(name: string | null | undefined, paksha: string | null | undefined): number | null {
  const n = (name ?? "").toLowerCase();
  if (!n) return null;
  if (n.startsWith("purn")) return 15;
  if (n.startsWith("aaus") || n.startsWith("amav") || n.startsWith("ausi")) return 30;
  // "chaturdashi" before "chaturthi": the longer prefix wins.
  let index = -1;
  for (let i = 0; i < TITHI_ORDER.length; i += 1) if (n.startsWith(TITHI_ORDER[i]!) && (index < 0 || TITHI_ORDER[i]!.length > TITHI_ORDER[index]!.length)) index = i;
  if (index < 0) return null;
  return (paksha ?? "").toLowerCase().includes("krishna") ? 16 + index : 1 + index;
}

/** The moon's look on tithi `n`, as an SF Symbol and an emoji. */
function moonPhase(n: number | null): { symbol: string; emoji: string } {
  if (n == null) return { symbol: "moonphase.waxing.crescent", emoji: "" };
  if (n === 30) return { symbol: "moonphase.new.moon", emoji: "🌑" };
  if (n === 15) return { symbol: "moonphase.full.moon", emoji: "🌕" };
  if (n <= 6) return { symbol: "moonphase.waxing.crescent", emoji: "🌒" };
  if (n <= 9) return { symbol: "moonphase.first.quarter", emoji: "🌓" };
  if (n <= 14) return { symbol: "moonphase.waxing.gibbous", emoji: "🌔" };
  if (n <= 21) return { symbol: "moonphase.waning.gibbous", emoji: "🌖" };
  if (n <= 24) return { symbol: "moonphase.last.quarter", emoji: "🌗" };
  return { symbol: "moonphase.waning.crescent", emoji: "🌘" };
}

/** The Moon at `ms`, and the next full or new moon after it, named by its local day ("भोलि", "पुष १०"). */
function moonFor(ms: number, today: string, lang: "ne" | "en", zone: string, bsShort: (iso: string) => string): WidgetMoon {
  let next = nextPrincipalPhase(ms);
  if (next.key !== "full" && next.key !== "new") next = nextPrincipalPhase(next.ms + 60_000);
  const day = isoToZoned(new Date(next.ms).toISOString(), zone).date;
  const when = day === today ? tFor(lang, "widgets.today") : day === shiftDate(today, 1) ? tFor(lang, "widgets.tomorrow") : bsShort(day);
  return {
    e: Math.round(elongationAt(ms)),
    lit: `${formatDigits(String(Math.round(moonLitAt(ms) * 100)), lang)}%`,
    next: tFor(lang, next.key === "full" ? "ui.learn.full_moon" : "ui.learn.new_moon"),
    when,
  };
}

async function gather(timezone: string, location: LocationParams | undefined): Promise<Built> {
  const today = todayIn(timezone);
  const bs = bsFromCivilIso(today);
  const next = bs.month === 12 ? { year: bs.year + 1, month: 1 } : { year: bs.year, month: bs.month + 1 };
  const prev = bs.month === 1 ? { year: bs.year - 1, month: 12 } : { year: bs.year, month: bs.month - 1 };
  // A panchanga day runs sunrise to sunrise: its pre-dawn windows fall on the next date, so the day
  // before today is fetched too.
  // Through the last timeline day, so the days iOS turns over to on its own carry their panchanga too.
  const dates = Array.from({ length: TIMELINE_DAYS + 1 }, (_, i) => shiftDate(today, i - 1));
  const [p, m, n, hy, hy2, ...day] = await Promise.all([
    fetchPatroMonth(prev.year, prev.month).catch(() => null),
    fetchPatroMonth(bs.year, bs.month).catch(() => null),
    fetchPatroMonth(next.year, next.month).catch(() => null),
    fetchHolidays(bs.year, "bs", location).catch(() => null),
    next.year !== bs.year ? fetchHolidays(next.year, "bs", location).catch(() => null) : Promise.resolve(null),
    ...dates.map((d) => fetchPanchanga(d, "ad", location).catch(() => null)),
  ]);
  const windows: Built["windows"] = [];
  const panchanga: Built["panchanga"] = {};
  const seen = new Set<string>();
  dates.forEach((d, i) => {
    const row = day[i];
    if (!row) return;
    panchanga[d] = asRow(row);
    try {
      const all = buildDayTimePicks(row, d);
      for (const [kind, list] of [["shubh", all.shubh], ["ashubh", all.ashubh]] as const) {
        for (const pick of list) {
          const id = `${pick.key}|${pick.startDate}|${pick.startTime}`;
          if (seen.has(id)) continue;
          seen.add(id);
          windows.push({ kind, pick });
        }
      }
    } catch {
      /* the list just leaves the muhurta out */
    }
  });
  // A window the server splits at sunrise (अमृत काल 04:47–06:21, 06:22–06:34) is one window.
  const abs = (date: string, time: string) => Date.parse(`${date}T${time}:00Z`);
  windows.sort((x, y) => x.pick.key.localeCompare(y.pick.key) || abs(x.pick.startDate, x.pick.startTime) - abs(y.pick.startDate, y.pick.startTime));
  const merged: Built["windows"] = [];
  for (const w of windows) {
    const last = merged.at(-1);
    if (last && last.pick.key === w.pick.key && abs(w.pick.startDate, w.pick.startTime) - abs(last.pick.endDate, last.pick.endTime) <= 2 * 60_000) {
      if (abs(w.pick.endDate, w.pick.endTime) > abs(last.pick.endDate, last.pick.endTime)) {
        last.pick = { ...last.pick, endDate: w.pick.endDate, endTime: w.pick.endTime };
      }
      continue;
    }
    merged.push({ kind: w.kind, pick: { ...w.pick } });
  }
  return {
    today,
    months: [...(p?.days ?? []), ...(m?.days ?? []), ...(n?.days ?? [])],
    holidays: [...(hy?.holidays ?? []), ...(hy2?.holidays ?? [])],
    windows: merged,
    panchanga,
  };
}

/** How long one widget gather is reused before the network is asked again. */
const GATHER_REUSE_MS = 5 * 60_000;
const gatherCache = new Map<string, { at: number; today: string; data: Promise<Built> }>();

/** The Lock Screen card's days past the widgets' own, computed once per place and calculation (a launch refreshes several times). */
const cardRows = new Map<string, Promise<PanchangaRow | null>>();
function cardRow(iso: string, location: LocationParams | undefined): Promise<PanchangaRow | null> {
  const key = `${calculationKey()}|${JSON.stringify(location ?? null)}|${iso}`;
  const hit = cardRows.get(key);
  if (hit) return hit;
  if (cardRows.size > 40) cardRows.clear();
  const row = fetchPanchanga(iso, "ad", location).then(
    (r) => asRow(r),
    () => {
      cardRows.delete(key);
      return null;
    },
  );
  cardRows.set(key, row);
  return row;
}

/**
 * `gather`, shared. App start, foreground, the notification sync and the guest refresh each
 * refresh the widget, often within a second of each other, and every call fetched the same three
 * months, the holidays and four panchanga days again (Sentry PATRO-F, four identical batches in
 * two seconds). Calls with the same place and calculation share one in-flight gather and reuse its result for
 * five minutes, or until the date changes. A gather that failed to get this month is not kept.
 */
function gatherShared(timezone: string, location: LocationParams | undefined): Promise<Built> {
  const key = `${calculationKey()}|${timezone}|${JSON.stringify(location ?? null)}`;
  const today = todayIn(timezone);
  const hit = gatherCache.get(key);
  if (hit && hit.today === today && Date.now() - hit.at < GATHER_REUSE_MS) return hit.data;
  const data = gather(timezone, location);
  gatherCache.set(key, { at: Date.now(), today, data });
  data.then(
    (built) => {
      if (built.months.length === 0 && gatherCache.get(key)?.data === data) gatherCache.delete(key);
    },
    () => {
      if (gatherCache.get(key)?.data === data) gatherCache.delete(key);
    },
  );
  return data;
}

/** The snapshot for `today` (a timeline entry can be built for tomorrow from the same data). */
function propsFor(today: string, data: Built, lang: "ne" | "en", timezone: string, events: CalendarEvent[], now: number): TodayWidgetProps {
  const en = lang === "en";
  const digits = (s: string | number) => formatDigits(s, lang);
  const tomorrow = shiftDate(today, 1);
  const bs = bsFromCivilIso(today);
  const monthName = (m: number) => (en ? BS_MONTH_NAMES[m - 1] : BS_MONTHS_NE[m - 1]) ?? "";
  const weekdayOf = (iso: string) => new Date(`${iso}T12:00:00Z`).getUTCDay();
  const weekdayName = (iso: string) => (en ? WEEKDAYS_EN : WEEKDAYS_NE)[weekdayOf(iso)] ?? "";
  const bsShort = (iso: string) => {
    const b = bsFromCivilIso(iso);
    return `${monthName(b.month)} ${digits(b.day)}`;
  };
  const adShort = (iso: string) => {
    const [y, mo, d] = iso.split("-").map(Number) as [number, number, number];
    return en ? `${AD_MONTHS_SHORT[mo - 1]} ${d}, ${y}` : `${digits(d)} ${AD_MONTHS_SHORT_NE[mo - 1]}`;
  };
  const row = dayAt(data.months, today);
  const sun = data.panchanga[today];

  // ── The month grid: whole weeks, Sunday first ──────────────────────────────
  const monthDays = data.months.filter((d) => bsFromCivilIso(d.ad_date ?? d.date ?? "").month === bs.month && bsFromCivilIso(d.ad_date ?? d.date ?? "").year === bs.year);
  const first = monthDays[0]?.ad_date ?? monthDays[0]?.date;
  const cells: WidgetCell[] = [];
  const eventDates = new Set<string>();
  const monthEnd = monthDays.at(-1)?.ad_date ?? monthDays.at(-1)?.date ?? today;
  const startMs = Date.parse(`${first ?? today}T00:00:00Z`) - 86_400_000;
  const endMs = Date.parse(`${monthEnd}T23:59:59Z`) + 86_400_000;
  for (const e of events) {
    for (const at of occurrences(e, startMs, endMs)) eventDates.add(isoToZoned(new Date(at).toISOString(), timezone).date);
  }
  if (first) {
    const lead = weekdayOf(first);
    const total = Math.ceil((lead + monthDays.length) / 7) * 7;
    for (let i = 0; i < total; i += 1) {
      const iso = shiftDate(first, i - lead);
      const b = bsFromCivilIso(iso);
      const outside = i < lead || i >= lead + monthDays.length;
      let k = "";
      if (iso === today) k += "t";
      if (!outside && holidayOn(data.holidays, iso)) k += "h";
      if (weekdayOf(iso) === 6) k += "s";
      if (outside) k += "o";
      if (!outside && festivalNames(dayAt(data.months, iso)).length > 0) k += "f";
      if (!outside && eventDates.has(iso)) k += "e";
      // Purnima and Aunsi as the calendar names the day's tithi (the Moon month widget marks them).
      const tn = (dayAt(data.months, iso)?.tithi ?? "").toLowerCase();
      if (!outside && tn.startsWith("purn")) k += "p";
      if (!outside && (tn.startsWith("aaus") || tn.startsWith("amav") || tn.startsWith("ausi"))) k += "n";
      // The Moon as the day's tithi is read: at sunrise (06:00 where the row has none).
      const rise = data.panchanga[iso]?.rise ?? "06:00";
      cells.push({ d: digits(b.day), a: String(Number(iso.slice(8, 10))), k, m: Math.floor(elongationAt(Date.parse(zonedToIso(iso, rise, timezone)))) });
    }
  }
  const firstAd = first ?? today;
  const lastAd = monthEnd;
  const adMonths = (iso: string) => Number(iso.slice(5, 7));
  const adMonthName = (m: number) => (en ? AD_MONTHS_SHORT[m - 1] : AD_MONTHS_SHORT_NE[m - 1]) ?? "";
  const monthSub =
    adMonths(firstAd) === adMonths(lastAd)
      ? `${adMonthName(adMonths(firstAd))} ${digits(firstAd.slice(0, 4))}`
      : `${adMonthName(adMonths(firstAd))} – ${adMonthName(adMonths(lastAd))} ${digits(lastAd.slice(0, 4))}`;

  // ── A day's list ─────────────────────────────────────────────────────────────
  const clock = (t: string) => digits(t);
  const SHOWN = new Set(["brahma_muhurta", "abhijit", "abhijit_muhurta", "amrit_kalam", "vijaya_muhurta", "godhuli_muhurta", "rahu_kalam", "yamaganda", "gulika"]);
  const dayItems = (iso: string): WidgetItem[] => {
    const items: WidgetItem[] = [];
    // A public holiday first, then the user's own entries (what they asked to see), then up to two
    // festivals, then the day's times: a widget row is small, and Tihar alone has six names.
    const holiday = holidayOn(data.holidays, iso);
    if (holiday) items.push({ time: "", title: (en ? holiday.name_en : holiday.name_ne) ?? holiday.name_ne ?? "", kind: "holiday" });
    const from = Date.parse(`${iso}T00:00:00Z`) - 14 * 3_600_000;
    const until = Date.parse(`${iso}T23:59:59Z`) + 14 * 3_600_000;
    const mine: { at: number; item: WidgetItem }[] = [];
    for (const e of events) {
      for (const at of occurrences(e, from, until)) {
        const z = isoToZoned(new Date(at).toISOString(), timezone);
        if (z.date !== iso) continue;
        mine.push(e.all_day ? { at: 0, item: { time: "", title: e.title, kind: kindOf(e) } } : { at, item: { time: clock(z.time), title: e.title, kind: kindOf(e) } });
      }
    }
    mine.sort((a, b) => a.at - b.at);
    items.push(...mine.map((m) => m.item));
    const fests = festivalNames(dayAt(data.months, iso)).filter((f) => !holiday || (f !== holiday.name_ne && f !== holiday.name_en));
    for (const f of fests.slice(0, holiday ? 1 : 2)) items.push({ time: "", title: f, kind: "festival" });

    const d = dayAt(data.months, iso);
    const timed: { sort: string; item: WidgetItem }[] = [];
    if (d?.sunrise) timed.push({ sort: d.sunrise, item: { time: clock(d.sunrise), title: tFor(lang, "widgets.sunrise"), kind: "sun" } });
    if (d?.sunset) timed.push({ sort: d.sunset, item: { time: clock(d.sunset), title: tFor(lang, "widgets.sunset"), kind: "sun" } });
    const nowClock = iso === today ? isoToZoned(new Date(now).toISOString(), timezone).time : "00:00";
    for (const { kind, pick: w } of data.windows) {
      if (!SHOWN.has(w.key)) continue;
      const startsHere = w.startDate === iso;
      const runsInto = w.startDate < iso && w.endDate === iso;
      if (!startsHere && !runsInto) continue;
      if (w.endDate === iso && w.endTime < nowClock) continue; // over already
      timed.push({
        sort: startsHere ? w.startTime : "00:00",
        item: { time: `${clock(w.startTime)}–${clock(w.endTime)}`, title: en ? w.nameEn : w.nameNe, kind },
      });
    }
    timed.sort((a, b) => a.sort.localeCompare(b.sort));
    items.push(...timed.map((t) => t.item));
    return items;
  };
  const days: WidgetDay[] = [
    { title: tFor(lang, "widgets.today"), sub: `${bsShort(today)} · ${weekdayName(today)}`, items: dayItems(today) },
    { title: tFor(lang, "widgets.tomorrow"), sub: `${bsShort(tomorrow)} · ${weekdayName(tomorrow)}`, items: dayItems(tomorrow) },
  ];

  // ── Coming festivals and holidays (month widget) ──────────────────────────
  const upcoming: WidgetItem[] = [];
  for (const d of data.months) {
    const iso = d.ad_date ?? d.date ?? "";
    if (iso < today || upcoming.length >= 8) continue;
    const holiday = holidayOn(data.holidays, iso);
    const names = festivalNames(d);
    const title = holiday ? ((en ? holiday.name_en : holiday.name_ne) ?? names[0]) : names[0];
    if (!title) continue;
    if (upcoming.at(-1)?.title === title) continue; // a holiday over several days, once
    const when = iso === today ? tFor(lang, "widgets.today") : iso === tomorrow ? tFor(lang, "widgets.tomorrow") : bsShort(iso);
    upcoming.push({ time: when, title, kind: holiday ? "holiday" : "festival" });
  }

  // ── The week ahead (agenda widget): the user's entries, holidays, and a festival on today/tomorrow ──
  const agenda: WidgetDay[] = [];
  for (let i = 0; i < 7; i += 1) {
    const iso = shiftDate(today, i);
    const items = dayItems(iso).filter((it) => {
      if (it.kind === "sun" || it.kind === "shubh" || it.kind === "ashubh") return false;
      return it.kind !== "festival" || i < 2;
    });
    if (items.length === 0) continue;
    const title = i === 0 ? tFor(lang, "widgets.today") : i === 1 ? tFor(lang, "widgets.tomorrow") : weekdayName(iso);
    agenda.push({ title, sub: bsShort(iso), items });
  }

  // ── The day's panchanga (panchanga widget) ─────────────────────────────────
  const pr = data.panchanga[today];
  const limbName = (l?: Limb) => (en ? l?.name : (l?.name_ne ?? l?.name)) ?? "";
  const untilOf = (l?: Limb) => {
    const end = l?.end ?? "";
    if (!end) return "";
    const [date, time] = end.split(" ") as [string, string | undefined];
    if (!time) return "";
    const when = date === today ? clock(time) : `${tFor(lang, "widgets.tomorrow")} ${clock(time)}`;
    return tFor(lang, "widgets.until", { time: when });
  };
  const pakshaText = (en ? pr?.paksha : pr?.paksha_ne) ?? "";
  const tithiName = limbName(pr?.tithi) || ((en ? row?.tithi : row?.tithi_ne) ?? "");
  const pakshaWords = pakshaText.replace(/\s*(पक्ष|paksha)$/i, "").trim();
  const titleCase = (t: string) => (en ? t.replace(/\b\w/g, (ch) => ch.toUpperCase()) : t);
  const tithiFull = pakshaWords ? titleCase(`${pakshaWords} ${tithiName}`) : tithiName;
  const phase = moonPhase(tithiNumber(pr?.tithi?.name ?? row?.tithi, pr?.paksha));
  const angas = [
    { label: tFor(lang, "widgets.nakshatra"), limb: pr?.nakshatra },
    { label: tFor(lang, "widgets.yoga"), limb: pr?.yoga },
    { label: tFor(lang, "widgets.karana"), limb: pr?.karana },
  ]
    .filter((a) => limbName(a.limb))
    .map((a) => ({ label: a.label, value: limbName(a.limb), until: untilOf(a.limb) }));
  const rashi = (en ? pr?.chandra_rashi : pr?.chandra_rashi_ne) ?? "";
  if (rashi) angas.push({ label: tFor(lang, "widgets.rashi"), value: rashi, until: "" });

  const nextFestival = upcoming[0];
  const nextEvent = days[0]!.items.concat(days[1]!.items).find((i) => i.kind === "event" || i.kind === "task" || i.kind === "appointment");
  const tithi = (en ? row?.tithi : row?.tithi_ne) ?? "";
  return {
    v: now,
    lockStyle: "date",
    homeStyle: "classic",
    bsDate: `${monthName(bs.month)} ${digits(bs.day)}, ${digits(bs.year)}`,
    weekday: weekdayName(today),
    tithi,
    tithiFull,
    tithiUntil: untilOf(pr?.tithi),
    moon: moonFor(now, today, lang, timezone, bsShort),
    moonSymbol: phase.symbol,
    moonEmoji: phase.emoji,
    angas,
    moonrise: pr?.moon?.rise ? clock(pr.moon.rise) : "",
    moonset: pr?.moon?.set ? clock(pr.moon.set) : "",
    ritu: (en ? pr?.ritu : pr?.ritu_ne) ?? "",
    agenda,
    labels: {
      allDay: tFor(lang, "widgets.all_day"),
      shubh: tFor(lang, "widgets.shubh"),
      ashubh: tFor(lang, "widgets.ashubh"),
      sunrise: tFor(lang, "widgets.sunrise"),
      sunset: tFor(lang, "widgets.sunset"),
      moonrise: tFor(lang, "widgets.moonrise"),
      moonset: tFor(lang, "widgets.moonset"),
      noEntries: tFor(lang, "widgets.no_entries"),
      world: tFor(lang, "widgets.world_time"),
      noEvents: tFor(lang, "widgets.no_events_two_days"),
    },
    paksha: "",
    day: digits(bs.day),
    month: monthName(bs.month),
    year: digits(bs.year),
    adDate: adShort(today),
    sunrise: sun?.rise ? clock(sun.rise) : "",
    sunset: sun?.set ? clock(sun.set) : "",
    monthTitle: `${monthName(bs.month)} ${digits(bs.year)}`,
    monthSub,
    heads: (en ? WEEKDAYS_SHORT.map((w) => w.slice(0, 2)) : WEEKDAYS_SHORT_NE.map(firstSyllable)) as string[],
    cells,
    days,
    upcoming,
    empty: tFor(lang, "widgets.nothing"),
    url: "vedicpatro://",
    festival: nextFestival?.title ?? "",
    festivalWhen: nextFestival?.time ?? "",
    event: nextEvent?.title ?? "",
    eventWhen: nextEvent?.time ?? "",
  };
}

/**
 * Refresh the home-screen widgets: the BS month, today and tomorrow (festivals, the user's events,
 * tasks and appointments, the day's muhurta), and the festivals to come. Called on each notification
 * sync. On iOS a timeline entry for tomorrow flips the widget at midnight without the app running.
 * A failure only leaves the last snapshot in place.
 */
type RefreshOptions = {
  lang: "ne" | "en";
  timezone: string;
  events: CalendarEvent[];
  location?: LocationParams;
  /** Build the Lock Screen card's preview even with no widget or Live Activity in this build (Expo Go). */
  preview?: boolean;
};

/** A repeat with the same inputs inside this window is skipped. */
const SAME_REFRESH_GAP_MS = 60_000;
/**
 * No widget work in the app's first seconds: it works out months on the one JS thread, and at launch that is
 * exactly when the reader is tapping. The Studio's previews (`preview`) do not wait.
 */
const LAUNCH_QUIET_MS = 10_000;
const startedAt = Date.now();
let refreshQueue: Promise<void> = Promise.resolve();
let lastRefresh: { key: string; at: number } | null = null;

/**
 * One refresh at a time, and none repeated: opening the app asks three times with the same data (the widget
 * refresher and two notification syncs), and each build of every widget's hourly timeline held the JS thread
 * long enough to make taps feel ignored.
 */
export function refreshTodayWidget(options: RefreshOptions): Promise<void> {
  const run = refreshQueue.then(async () => {
    const quiet = startedAt + LAUNCH_QUIET_MS - Date.now();
    // A background redraw (the hourly task) has seconds to finish and no reader to wait for.
    if (quiet > 0 && !options.preview && AppState.currentState === "active") await new Promise((resolve) => setTimeout(resolve, quiet));
    const key = JSON.stringify([calculationKey(), options.lang, options.timezone, options.location ?? null, options.events]);
    if (!options.preview && lastRefresh?.key === key && Date.now() - lastRefresh.at < SAME_REFRESH_GAP_MS) return;
    await buildTodayWidget(options);
    lastRefresh = { key, at: Date.now() };
  });
  refreshQueue = run.catch(() => {});
  return run;
}

async function buildTodayWidget(options: RefreshOptions): Promise<void> {
  if (!NAMES.some((n) => load(n)) && !loadActivity() && !options.preview) return;
  const { lang, timezone, events, location } = options;
  // The weather and clock widgets' forecast, fetched beside the rest.
  const forecastP = options.preview || load("WeatherWidget") || load("ClockWidget") || load("TilesWidget") || load("ClocksWidget") || load("StatusWidget") || load("HourLineWidget") ? forecastFor(location) : Promise.resolve(null);
  const data = await gatherShared(timezone, location);
  setFestivalsAhead(festivalsAhead(data, lang));
  const tomorrowIso = shiftDate(data.today, 1);
  // Local midnight in the place's zone, as an instant.
  const offset = Date.parse(`${data.today}T12:00:00Z`) - Date.parse(`${isoToZoned(`${data.today}T12:00:00Z`, timezone).date}T${isoToZoned(`${data.today}T12:00:00Z`, timezone).time}:00Z`);
  const midnight = new Date(Date.parse(`${tomorrowIso}T00:00:00Z`) + offset);
  const now = propsFor(data.today, data, lang, timezone, events, Date.now());
  const tomorrow = propsFor(tomorrowIso, data, lang, timezone, events, midnight.getTime());
  // iOS keeps turning the days over from these while the app stays closed (it showed tomorrow for good
  // after two days). shortcut: 24 h steps drift an hour across a DST change; Nepal has none.
  const ahead = Array.from({ length: TIMELINE_DAYS - 2 }, (_, k) => {
    const at = midnight.getTime() + (k + 1) * 86_400_000;
    return { date: new Date(at), props: propsFor(shiftDate(data.today, k + 2), data, lang, timezone, events, at) };
  });
  const forecast = await forecastP;
  const sunOf = (iso: string) => {
    const r = data.panchanga[iso];
    return r?.rise && r.set ? { rise: Date.parse(zonedToIso(iso, r.rise, timezone)), set: Date.parse(zonedToIso(iso, r.set, timezone)) } : null;
  };
  hourly = { forecast, zone: timezone, sun: new Map([data.today, tomorrowIso].map((iso) => [iso, sunOf(iso)])) };
  // The Studio's previews of the weather and clock widgets draw from these.
  const sunToday = hourly.sun.get(data.today);
  now.weather = forecast ? (widgetWeather(forecast, Date.now(), timezone, lang) ?? undefined) : undefined;
  now.sunAt = sunToday ? (Date.now() - sunToday.rise) / (sunToday.set - sunToday.rise) : undefined;
  const [hNow = 0, mNow = 0] = isoToZoned(new Date().toISOString(), timezone).time.split(":").map(Number);
  now.clockFrom = Date.now() - (Date.now() % 60_000) - ((hNow % 12 || 12) * 60 + mNow) * 60_000;
  now.clockPart = dayPart(hNow, lang);
  now.clockHour = String(hNow % 12 || 12);
  now.sunDay = sunToday ? [dayFrac(sunToday.rise, timezone), dayFrac(sunToday.set, timezone), (hNow * 60 + mNow) / 1440] : undefined;
  last = { now, tomorrow, ahead, midnight, today: data.today, lang };
  const stored = await loadStoredLocation().catch(() => null);
  placeLabel = stored?.label?.split(",")[0]?.trim() || forecast?.place || "";
  placeMeta = { region: stored?.label?.split(",").slice(1).join(",").trim() || undefined, globe: globeFor(location?.lon ?? stored?.params.lon) };
  Object.assign(now, placeMeta);
  now.clocks = clocksAt(Date.now(), clockCities(await loadWidgetStyle(), placeLabel, timezone, lang), lang, sunToday ?? null, timezone);
  previewListeners.forEach((fn) => fn());
  // The Lock Screen card: a week ahead, which the server sends at its times while the app is closed.
  // It goes up at once with the widgets' days; the days past them (only while the card is on) follow.
  const style = await loadWidgetStyle();
  const rows: Record<string, PanchangaRow | null | undefined> = { ...data.panchanga };
  // The reader's entries over the card's week, as instants: its calendar and task rows.
  const nowMs = Date.now();
  const agenda: CardAgendaItem[] = events.flatMap((e) =>
    occurrences(e, nowMs - 86_400_000, nowMs + (CARD_DAYS + 1) * 86_400_000).map((at) => ({ at, title: e.title, kind: e.kind === "task" || e.kind === "appointment" ? e.kind : "event", allDay: Boolean(e.all_day) })),
  );
  const setCard = () => {
    const withRows: Built = { ...data, panchanga: Object.fromEntries(Object.entries(rows).filter((e): e is [string, PanchangaRow] => e[1] != null)) };
    const days: CardDay[] = [];
    for (let i = 0; i < CARD_DAYS; i += 1) {
      const iso = shiftDate(data.today, i);
      const row = rows[iso];
      if (i >= 3 && !row) break; // the days stay in a row
      const props = i === 0 ? now : i === 1 ? tomorrow : propsFor(iso, withRows, lang, timezone, events, midnight.getTime() + (i - 1) * 86_400_000);
      // A day's lagnas run sunrise to sunrise: before today's sunrise the lagna is yesterday's last one.
      const lagna = i === 0 ? [...(rows[shiftDate(iso, -1)]?.lagna_spans ?? []), ...(row?.lagna_spans ?? [])] : row?.lagna_spans;
      days.push({ iso, props, tithiEnd: row?.tithi?.end, lagna, nakshatra: chainOf(row?.nakshatra), yoga: chainOf(row?.yoga), karana: chainOf(row?.karana), rise: row?.rise, set: row?.set });
    }
    cardInput = { lang, timezone, location, days, agenda };
  };
  setCard();
  await push(style);
  if (Platform.OS !== "ios" || style.card === "off" || !loadActivity()) return;
  const missing = Array.from({ length: CARD_DAYS }, (_, i) => shiftDate(data.today, i)).filter((iso) => !rows[iso]);
  if (missing.length === 0) return;
  await Promise.all(
    missing.map(async (iso) => {
      rows[iso] = await cardRow(iso, location);
    }),
  );
  setCard();
  await push(style);
}

/** The festivals and public holidays from today on, once each, for the countdown's "next festival". */
function festivalsAhead(data: Built, lang: "ne" | "en"): Festival[] {
  const out: Festival[] = [];
  for (const d of data.months) {
    const iso = d.ad_date ?? d.date ?? "";
    if (iso < data.today) continue;
    const holiday = holidayOn(data.holidays, iso);
    const named = (d.festivals ?? []).map((f) => (typeof f === "string" ? f : ((lang === "en" ? (f.name_en ?? f.name) : f.name_ne) ?? f.name ?? ""))).filter(Boolean);
    const title = (holiday ? (lang === "en" ? holiday.name_en : holiday.name_ne) : null) ?? named[0];
    if (title && out.at(-1)?.title !== title) out.push({ iso, title });
  }
  return out;
}

/** Days of iOS timeline entries from today: what the widget can show with the app unopened. */
const TIMELINE_DAYS = 5;
let last: {
  now: TodayWidgetProps;
  tomorrow: TodayWidgetProps;
  /** The days after tomorrow, each from its local midnight. */
  ahead: { date: Date; props: TodayWidgetProps }[];
  midnight: Date;
  today: string;
  lang: "ne" | "en";
} | null = null;
/** The reader's place name, for the Two clocks widget's first city. */
let placeLabel = "";
/** The place's region and its side of the world (the Hour line widget's globe). */
let placeMeta: { region?: string; globe?: string } = {};
/** The SF Symbol globe turned to a longitude's side of the world. */
const globeFor = (lon?: number) => (lon == null ? undefined : lon < -25 ? "globe.americas.fill" : lon < 65 ? "globe.europe.africa.fill" : "globe.asia.australia.fill");
let hourly: { forecast: Forecast | null; zone: string; sun: Map<string, { rise: number; set: number } | null> } | null = null;

/** An instant's place in its local day in `zone`, 0 at midnight to 1. */
const dayFrac = (ms: number, zone: string) => {
  const [h = 0, m = 0] = isoToZoned(new Date(ms).toISOString(), zone).time.split(":").map(Number);
  return (h * 60 + m) / 1440;
};

/**
 * The Two clocks widget's cities: the reader's place, then the Lock Screen card's second city if picked, else the
 * phone's own time zone when it differs from the place's, else Kathmandu (London when the place is in Nepal).
 */
function clockCities(style: WidgetStyle, placeLabel: string, zone: string, lang: "ne" | "en"): CardPlace[] {
  const phone = validTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [a, b] = cardPlaces(style, { label: placeLabel, tz: zone }, lang);
  const first = { ...a, label: a.label || placeLabel };
  const own = !style.city2 && phone !== validTimeZone(a.tz) ? { label: phone.split("/").at(-1)!.replace(/_/g, " "), tz: phone } : null;
  // Two clocks in one zone tell nothing: then the second is Kathmandu, or London from Nepal.
  const second = own ?? (validTimeZone(b.tz) !== validTimeZone(a.tz) ? b : cardPlaces({ ...style, city2: null }, first, lang)[1]);
  // A third for the World time widgets: the first of these in a zone not shown yet.
  const shown = new Set([first.tz, second.tz].map(validTimeZone));
  const third = THIRD_CITIES.find((c) => !shown.has(c.tz)) ?? THIRD_CITIES[0]!;
  return [first, second, { label: tFor(lang, third.key), tz: third.tz }];
}
const THIRD_CITIES = [
  { tz: "Europe/London", key: "widgets.city_london" },
  { tz: "America/New_York", key: "widgets.city_new_york" },
  { tz: "Asia/Tokyo", key: "widgets.city_tokyo" },
  { tz: "Asia/Kathmandu", key: "widgets.city_kathmandu" },
] as const;

/** Each city's clock at `t`: its hour and the 12-hour mark its minutes timer counts from, its UTC offset and day part. */
function clocksAt(t: number, cities: CardPlace[], lang: "ne" | "en", sun: { rise: number; set: number } | null = null, zone = ""): WidgetClock[] {
  const minute = t - (t % 60_000);
  const digits = (v: string | number) => formatDigits(v, lang);
  let first = 0;
  return cities.map((city, i) => {
    const local = isoToZoned(new Date(minute).toISOString(), city.tz);
    const [h = 0, m = 0] = local.time.split(":").map(Number);
    const h12 = h % 12 || 12;
    const off = Math.round((Date.parse(`${local.date}T${local.time.slice(0, 5)}:00Z`) - minute) / 60_000);
    const sign = off < 0 ? "-" : "+";
    const a = Math.abs(off);
    const label = `UTC${sign}${Math.floor(a / 60)}${a % 60 ? `:${String(a % 60).padStart(2, "0")}` : ""}`;
    if (i === 0) first = off;
    // The place's own day by its sunrise and sunset; the other cities' by the clock (6 to 18).
    const own = i === 0 && sun && validTimeZone(city.tz) === validTimeZone(zone);
    const [up, down] = own ? [dayFrac(sun.rise, zone) * 24, dayFrac(sun.set, zone) * 24] : [6, 18];
    const bar = Array.from({ length: 24 }, (_, k) => (k + 0.5 < up || k + 0.5 >= down ? "n" : k < 9 ? "m" : k < 17 ? "w" : "e")).join("");
    const b = bsFromCivilIso(local.date);
    const wd = (lang === "en" ? WEEKDAYS_SHORT : WEEKDAYS_SHORT_NE)[new Date(`${local.date}T12:00:00Z`).getUTCDay()] ?? "";
    const d = off - first;
    const rel = i === 0 ? "" : `${d < 0 ? "-" : "+"}${Math.floor(Math.abs(d) / 60)}${Math.abs(d) % 60 ? `:${String(Math.abs(d) % 60).padStart(2, "0")}` : ""}h`;
    return {
      label: city.label,
      off: digits(label),
      hour: String(h12),
      from: minute - (h12 * 60 + m) * 60_000,
      day: h >= up && h < down,
      part: dayPart(h, lang),
      h,
      marks: [0, 3, 6, 9].map((k) => digits(`${String((h + k) % 24).padStart(2, "0")}:00`)),
      bar,
      date: `${wd}, ${(lang === "en" ? BS_MONTH_NAMES : BS_MONTHS_NE)[b.month - 1] ?? ""} ${digits(b.day)}`,
      rel: digits(rel),
    };
  });
}

/** The part of the day beside the clock: AM/PM in English, the Nepali day parts (morning to night) otherwise. */
const dayPart = (h: number, lang: "ne" | "en") =>
  lang === "en" ? (h < 12 ? "AM" : "PM") : tFor("ne", `widgets.part_${h >= 4 && h < 12 ? "morning" : h >= 12 && h < 16 ? "afternoon" : h >= 16 && h < 20 ? "evening" : "night"}`);

/**
 * An hourly widget's timeline from now: an entry at each local hour for 30 hours, each with that hour's clock mark
 * (a timer from the 12-hour mark: 1:00 to 12:59, the seconds cut), the Sun's place and the weather then.
 */
function hourlyEntries(kind: WidgetKind, looks: Partial<TodayWidgetProps>, style: WidgetStyle): Entry[] {
  if (!last || !hourly) return [];
  const { zone, forecast, sun } = hourly;
  const { lang, midnight } = last;
  const t0 = Date.now();
  // The hour marks of each zone shown: the place's, and for the Two clocks widget its second city's (Nepal's
  // hour turns at :15 in most other zones), so every hour digit changes on time.
  const cities = kind === "clocks" || kind === "clock" ? clockCities(style, placeLabel, zone, lang) : [];
  const zones = [...new Set([zone, ...cities.map((c) => c.tz)])];
  const marks = [
    ...new Set([
      t0,
      ...zones.flatMap((z) => {
        const minute = Number(isoToZoned(new Date(t0).toISOString(), z).time.slice(3, 5));
        const next = t0 - (t0 % 60_000) - minute * 60_000 + 3_600_000;
        return Array.from({ length: 30 }, (_, k) => next + k * 3_600_000);
      }),
    ]),
  ].sort((a, b) => a - b);
  return marks.map((t) => {
    const local = isoToZoned(new Date(t).toISOString(), zone);
    const [h = 0, m = 0] = local.time.split(":").map(Number);
    const h12 = h % 12 || 12;
    const s = sun.get(local.date);
    const base = t >= midnight.getTime() ? last!.tomorrow : last!.now;
    const props: TodayWidgetProps = {
      ...base,
      ...looks,
      v: t0,
      clockFrom: t - (t % 60_000) - (h12 * 60 + m) * 60_000,
      clockWide: h12 >= 10,
      clockPart: dayPart(h, lang),
      sunAt: s ? (t - s.rise) / (s.set - s.rise) : undefined,
      clockHour: String(h12),
      sunDay: s ? [dayFrac(s.rise, zone), dayFrac(s.set, zone), (h * 60 + m) / 1440] : undefined,
      weather: forecast ? (widgetWeather(forecast, t, zone, lang) ?? undefined) : undefined,
      clocks: cities.length ? clocksAt(t, cities, lang, s ?? null, zone) : undefined,
      ...placeMeta,
    };
    return { date: new Date(t), props: shapeFor(kind, props, style) };
  });
}
const previewListeners = new Set<() => void>();
/** Today's widget content as last built, for the previews in Preferences; null before the first refresh. */
export function useTodayPreview(): TodayWidgetProps | null {
  return useSyncExternalStore(
    (fn) => {
      previewListeners.add(fn);
      return () => previewListeners.delete(fn);
    },
    () => last?.now ?? null,
  );
}
let cardInput: { lang: "ne" | "en"; timezone: string; location: LocationParams | undefined; days: CardDay[]; agenda: CardAgendaItem[] } | null = null;

/** Redraw the widgets in a newly picked style from the last snapshot; false when there is none yet. */
export async function applyWidgetStyle(style: WidgetStyle): Promise<boolean> {
  if (!last) return false;
  await push(style);
  return true;
}

/** The verses last read, kept for when the document cannot be read (offline): the widget keeps its verse. */
let lastVerses: { key: string; verses: WidgetVerse[] } | null = null;
async function versesFor(style: WidgetStyle, today: string, lang: "ne" | "en"): Promise<WidgetVerse[]> {
  const key = [style.verseDoc, style.verseFrom, style.verseText, lang].join("|");
  try {
    const verses = await dailyVerses(style.verseDoc!, style.verseFrom || today, today, style.verseText, lang, TIMELINE_DAYS);
    lastVerses = { key, verses };
    return verses;
  } catch {
    return lastVerses?.key === key ? lastVerses.verses : [];
  }
}

async function push(style: WidgetStyle): Promise<void> {
  if (!last) return;
  const card = cardInput ? pushCard(cardInput.days, cardInput.agenda, style, cardInput.lang, cardInput.timezone, cardInput.location).catch(() => {}) : Promise.resolve();
  const looks = { lockStyle: style.lock, homeStyle: style.home };
  const { midnight } = last;
  // The Lock Screen's verse style: today's verse of the picked document, and tomorrow's for the midnight entry.
  // The gallery's Daily verse widget works with no setup: the Gita from the day it first draws, kept so the order holds.
  if (!style.verseDoc && load("VerseWidget")) {
    setWidgetStyle({ verseDoc: "bhagavad-gita", verseFrom: last.today });
    style = { ...style, verseDoc: "bhagavad-gita", verseFrom: last.today };
  }
  const verses = (style.lock === "verse" || style.home === "verse" || load("VerseWidget")) && style.verseDoc ? await versesFor(style, last.today, last.lang) : [];
  for (const name of NAMES) {
    const w = load(name);
    if (!w) continue;
    if (HOURLY.has(name)) {
      const entries = hourlyEntries(KIND_OF[name], looks, style);
      try {
        if (entries[0]) w.updateSnapshot(entries[0].props);
        if (Platform.OS === "ios" && w.updateTimeline && entries.length) w.updateTimeline(entries);
      } catch {
        /* no widget support (Expo Go, a build without this widget) */
      }
      continue;
    }
    // The countdown's days left, as of each entry's day.
    const count = (k: number) => (name === "CountdownWidget" ? { count: countFor(shiftDate(last!.today, k), style, last!.lang), empty: tFor(last!.lang, "widgets.countdown_empty") } : {});
    const now = shapeFor(KIND_OF[name], { ...last.now, v: Date.now(), ...looks, verse: verses[0], ...count(0) }, style);
    const tomorrow = shapeFor(KIND_OF[name], { ...last.tomorrow, ...looks, verse: verses[1] ?? verses[0], ...count(1) }, style);
    try {
      w.updateSnapshot(now);
    } catch {
      continue; // no widget support (Expo Go, old build)
    }
    // iOS: tomorrow's entry flips the widget at local midnight without the app running. The snapshot
    // above stays if the timeline call fails.
    if (Platform.OS === "ios" && w.updateTimeline) {
      try {
        w.updateTimeline([
          { date: new Date(), props: now },
          { date: midnight, props: tomorrow },
          ...last.ahead.map((e, k) => ({ date: e.date, props: shapeFor(KIND_OF[name], { ...e.props, ...looks, verse: verses[k + 2] ?? verses.at(-1), ...count(k + 2) }, style) })),
        ]);
      } catch {
        /* keep the snapshot */
      }
    }
  }
  await card;
}
