import { tFor } from "@vedic-patro/i18n/runtime";
import type { WidgetStyle } from "@/lib/widgets/widget-style";
import { PLAIN_LOOK, type TodayWidgetProps, type WidgetDay, type WidgetItem } from "@/widgets/today-widget-props";

/** What each Home Screen widget can show, picked in its editor in Widget Studio; all of it at first. */
export const WIDGET_SHOW = {
  today: ["festivals", "entries", "muhurta", "tomorrow"],
  month: ["holidays", "festivals", "entries", "ad", "upcoming"],
  agenda: ["festivals", "events", "tasks", "appointments"],
  panchanga: ["nakshatra", "yoga", "karana", "rashi", "times", "muhurta"],
  weather: ["hours", "days"],
  clock: ["sun", "weather", "tithi"],
  countdown: ["weekday", "date"],
  moon: ["tithi", "upcoming"],
  tiles: ["weather", "sun"],
  clocks: ["weather"],
} as const;
export type WidgetKind = keyof typeof WIDGET_SHOW;
export type WidgetShow<K extends WidgetKind> = (typeof WIDGET_SHOW)[K][number];
export const SHOW_KEY = { today: "todayShow", month: "monthShow", agenda: "agendaShow", panchanga: "panchangaShow", weather: "weatherShow", clock: "clockShow", countdown: "countdownShow", moon: "moonShow", tiles: "tilesShow", clocks: "clocksShow" } as const;

const ITEM_KINDS: Record<string, WidgetItem["kind"][]> = {
  festivals: ["holiday", "festival"],
  entries: ["event", "task", "appointment"],
  events: ["event"],
  tasks: ["task"],
  appointments: ["appointment"],
  muhurta: ["shubh", "ashubh"],
};
const ANGA_KEY: Record<string, string> = { nakshatra: "widgets.nakshatra", yoga: "widgets.yoga", karana: "widgets.karana", rashi: "widgets.rashi" };

/** A widget's content with what the reader turned off taken out (the same props feed every widget), and its paper. */
export function shapeFor(kind: WidgetKind, p: TodayWidgetProps, style: WidgetStyle): TodayWidgetProps {
  return { ...contentFor(kind, p, style), ...(style.looks[kind] ?? PLAIN_LOOK) };
}

function contentFor(kind: WidgetKind, p: TodayWidgetProps, style: WidgetStyle): TodayWidgetProps {
  const show = new Set<string>(style[SHOW_KEY[kind]]);
  const off = new Set((WIDGET_SHOW[kind] as readonly string[]).filter((k) => !show.has(k)).flatMap((k) => ITEM_KINDS[k] ?? []));
  const items = (list: WidgetItem[]) => list.filter((i) => !off.has(i.kind));
  const days = (list: WidgetDay[]) => list.map((d) => ({ ...d, items: items(d.items) }));
  if (kind === "countdown") {
    const c = p.count;
    return { ...p, days: [], agenda: [], upcoming: [], cells: [], angas: [], count: c && { ...c, weekday: show.has("weekday") ? c.weekday : "", date: show.has("date") ? c.date : "" } };
  }
  if (kind === "moon") {
    const lean = { ...p, days: [], agenda: [], upcoming: [], angas: [] };
    return { ...lean, tithi: show.has("tithi") ? p.tithi : "", tithiFull: show.has("tithi") ? p.tithiFull : "", moon: p.moon && (show.has("upcoming") ? p.moon : { ...p.moon, next: "", when: "" }) };
  }
  if (kind === "tiles" || kind === "clocks") {
    // Hourly, like the clock: only today's first row (the tiles' festival) of the lists is read.
    const lean = { ...p, days: p.days.slice(0, 1), agenda: [], upcoming: [], cells: p.cells.filter((x) => x.k.includes("t")), angas: [] };
    // The Two-city calendar reads the next two days of the reader's entries.
    if (kind === "clocks") return { ...lean, days: [], agenda: days(p.agenda.slice(0, 2)), weather: show.has("weather") ? p.weather : undefined };
    const sun = show.has("sun");
    return { ...lean, sunrise: sun ? p.sunrise : "", sunset: sun ? p.sunset : "", sunDay: sun ? p.sunDay : undefined, weather: show.has("weather") ? p.weather : undefined };
  }
  if (kind === "weather" || kind === "clock") {
    // Lean: these widgets get an entry an hour, and read none of the lists.
    const lean = { ...p, days: [], agenda: [], upcoming: [], cells: [], angas: [] };
    if (kind === "weather") return { ...lean, weather: p.weather && { ...p.weather, hours: show.has("hours") ? p.weather.hours : [], days: show.has("days") ? p.weather.days : [] } };
    const sun = show.has("sun");
    return { ...lean, sunrise: sun ? p.sunrise : "", sunset: sun ? p.sunset : "", sunAt: sun ? p.sunAt : undefined, sunDay: sun ? p.sunDay : undefined, weather: show.has("weather") ? p.weather : undefined, tithi: show.has("tithi") ? p.tithi : "", tithiFull: show.has("tithi") ? p.tithiFull : "" };
  }
  if (kind === "today") return { ...p, days: days(show.has("tomorrow") ? p.days : p.days.slice(0, 1)), upcoming: items(p.upcoming) };
  if (kind === "agenda") return { ...p, days: days(p.days), agenda: days(p.agenda).filter((d, i) => i === 0 || d.items.length > 0) };
  if (kind === "month") {
    const drop = [show.has("holidays") ? "" : "h", show.has("festivals") ? "" : "f", show.has("entries") ? "" : "e"].filter(Boolean);
    return {
      ...p,
      days: days(p.days),
      upcoming: show.has("upcoming") ? items(p.upcoming) : [],
      cells: p.cells.map((c) => ({ ...c, a: show.has("ad") ? c.a : "", k: drop.reduce((k, f) => k.replace(f, ""), c.k) })),
    };
  }
  const named = (label: string, key: string) => label === tFor("ne", key) || label === tFor("en", key);
  const times = show.has("times");
  return {
    ...p,
    days: days(p.days),
    angas: p.angas.filter((a) => !Object.entries(ANGA_KEY).some(([id, key]) => !show.has(id) && named(a.label, key))),
    sunrise: times ? p.sunrise : "",
    sunset: times ? p.sunset : "",
    moonrise: times ? p.moonrise : "",
    moonset: times ? p.moonset : "",
  };
}
