import AsyncStorage from "@react-native-async-storage/async-storage";
import { fetchWeatherForecast, type LocationParams } from "@vedic-patro/api-client";
import { formatDigits, WEEKDAYS_SHORT, WEEKDAYS_SHORT_NE } from "@vedic-patro/domain/calendar/bs-calendar";
import { isoToZoned } from "@vedic-patro/domain/calendar/event-time";
import { tFor } from "@vedic-patro/i18n/runtime";
import type { WidgetWeather } from "@/widgets/today-widget-props";
import { parseUnits, WEATHER_UNITS_KEY, weatherKind, type WeatherKind } from "@vedic-patro/features/weather";
import { placesStorage } from "@/lib/places-sync";

/** SF Symbols for a weather kind, by day and by night. */
export const WEATHER_SYMBOL: Record<WeatherKind, [string, string]> = {
  clear: ["sun.max.fill", "moon.stars.fill"],
  partly: ["cloud.sun.fill", "cloud.moon.fill"],
  cloudy: ["cloud.fill", "cloud.fill"],
  fog: ["cloud.fog.fill", "cloud.fog.fill"],
  drizzle: ["cloud.drizzle.fill", "cloud.drizzle.fill"],
  rain: ["cloud.rain.fill", "cloud.rain.fill"],
  showers: ["cloud.sun.rain.fill", "cloud.moon.rain.fill"],
  snow: ["cloud.snow.fill", "cloud.snow.fill"],
  thunder: ["cloud.bolt.rain.fill", "cloud.bolt.rain.fill"],
};
type Hour = { at: number; c: number; kind: WeatherKind; date: string };
export type Forecast = { hours: Hour[]; days: Map<string, { max: number | null; min: number | null; kind: WeatherKind; rise: number; set: number }>; place: string; fahrenheit: boolean };

/** The hourly forecast for the reader's place, as instants. */
/** The last forecast fetched, with its place: a failed fetch (offline, a slow network) falls back to it, so the
 *  widgets keep their weather instead of losing it until the next refresh. */
const CACHE_KEY = "widgets:forecast";
type Fetched = Awaited<ReturnType<typeof fetchWeatherForecast>>;
async function fetchOrCached(location: LocationParams | undefined): Promise<Fetched | null> {
  const where = JSON.stringify(location ?? null);
  const res = await fetchWeatherForecast(location).catch(() => null);
  if (res?.forecast?.hourly) {
    void AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ where, res })).catch(() => {});
    return res;
  }
  const raw = await AsyncStorage.getItem(CACHE_KEY).catch(() => null);
  try {
    const kept = raw ? (JSON.parse(raw) as { where: string; res: Fetched }) : null;
    return kept?.where === where ? kept.res : null;
  } catch {
    return null;
  }
}

export async function forecastFor(location: LocationParams | undefined): Promise<Forecast | null> {
  const res = await fetchOrCached(location);
  const f = res?.forecast;
  if (!f?.hourly) return null;
  const raw = await Promise.resolve(placesStorage.read(WEATHER_UNITS_KEY)).catch(() => null);
  const offset = (f.utc_offset_seconds ?? 0) * 1000;
  const hours: Hour[] = [];
  f.hourly.time.forEach((t, i) => {
    const c = f.hourly?.temperature_2m[i];
    if (c == null) return;
    hours.push({ at: Date.parse(`${t}:00Z`) - offset, c, kind: weatherKind(f.hourly?.weather_code[i]), date: t.slice(0, 10) });
  });
  const days = new Map((f.daily?.time ?? []).map((d, i) => [d, { max: f.daily?.temperature_2m_max[i] ?? null, min: f.daily?.temperature_2m_min[i] ?? null, kind: weatherKind(f.daily?.weather_code[i]), rise: Date.parse(`${f.daily?.sunrise[i]}:00Z`) - offset, set: Date.parse(`${f.daily?.sunset[i]}:00Z`) - offset }]));
  return { hours, days, place: res?.location?.name ?? "", fahrenheit: raw ? parseUnits(raw).temp === "f" : false };
}


/**
 * The Weather and Clock widgets' forecast as it stands at `at`: that hour, the six after it and the next five days,
 * in the reader's units and digits.
 */
export function widgetWeather(f: Forecast, at: number, zone: string, lang: "ne" | "en"): WidgetWeather | null {
  const i = f.hours.findIndex((h) => h.at + 3_600_000 > at);
  const now = f.hours[i];
  if (!now) return null;
  const digits = (n: number) => formatDigits(String(n), lang);
  const deg = (c: number | null) => (c == null ? "" : `${digits(Math.round(f.fahrenheit ? (c * 9) / 5 + 32 : c))}°`);
  const sunUp = (t: number, date: string) => {
    const d = f.days.get(date);
    return d ? t >= d.rise && t < d.set : true;
  };
  const sym = (kind: WeatherKind, t: number, date: string) => WEATHER_SYMBOL[kind][sunUp(t, date) ? 0 : 1];
  const hourName = (t: number) => {
    const h = Number(isoToZoned(new Date(t).toISOString(), zone).time.slice(0, 2));
    return lang === "en" ? `${h % 12 || 12}${h < 12 ? "AM" : "PM"}` : tFor("ne", "widgets.hour_at", { h: digits(h) });
  };
  const today = f.days.get(now.date);
  const names = lang === "en" ? WEEKDAYS_SHORT : WEEKDAYS_SHORT_NE;
  return {
    place: f.place,
    temp: deg(now.c),
    sym: sym(now.kind, at, now.date),
    label: tFor(lang, `weather.kind.${now.kind}`),
    hi: deg(today?.max ?? null),
    lo: deg(today?.min ?? null),
    hours: f.hours.slice(i + 1, i + 7).map((h) => ({ t: hourName(h.at), c: deg(h.c), sym: sym(h.kind, h.at, h.date) })),
    days: [...f.days.entries()]
      .filter(([d]) => d > now.date)
      .slice(0, 5)
      .map(([d, v]) => ({ d: names[new Date(`${d}T12:00:00Z`).getUTCDay()] ?? "", hi: deg(v.max), lo: deg(v.min), sym: WEATHER_SYMBOL[v.kind][0] })),
  };
}
