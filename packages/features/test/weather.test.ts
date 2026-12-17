import type { InterpolationValues } from "@vedic-patro/i18n/runtime";
import { test } from "node:test";
import assert from "node:assert/strict";
import type { WeatherForecastResponse } from "@vedic-patro/api-client";
import { buildWeatherView, compassPoint, daylightAt, hourlyRows, placeHourKey, uvLevel, weatherKind } from "../src/weather/model";

const text = { t: (k: string, v?: InterpolationValues) => (v ? `${k}:${JSON.stringify(v)}` : k), digits: (s: string | number) => String(s), lang: "en" };

const data = {
  location: { name: "Kathmandu", latitude: 27.7, longitude: 85.3 },
  forecast: {
    utc_offset_seconds: 20700,
    hourly: {
      time: ["2026-11-25T13:00", "2026-11-25T14:00", "2026-11-25T15:00"],
      temperature_2m: [18.4, 19.6, null],
      precipitation_probability: [0, 10, 20],
      weather_code: [0, 3, 95],
      wind_speed_10m: [4.2, 5.5, 6],
    },
    daily: {
      time: ["2026-11-24", "2026-11-25", "2026-11-26"],
      weather_code: [1, 2, 61],
      temperature_2m_max: [20, 21.2, 17],
      temperature_2m_min: [6, 7.4, 8],
      precipitation_probability_max: [0, 10, 80],
      sunrise: ["2026-11-24T06:38", "2026-11-25T06:39", "2026-11-26T06:40"],
      sunset: ["2026-11-24T17:05", "2026-11-25T17:05", "2026-11-26T17:04"],
      uv_index_max: [4, 4.4, 2],
    },
  },
  forecast_days: 16,
  display_days: 7,
  source: "Open-Meteo",
  fetched_at: 0,
  cached: true,
} satisfies WeatherForecastResponse;

test("WMO codes fold into kinds", () => {
  assert.deepEqual([0, 2, 3, 45, 53, 63, 73, 81, 85, 95].map(weatherKind), [
    "clear", "partly", "cloudy", "fog", "drizzle", "rain", "snow", "showers", "snow", "thunder",
  ]);
});

test("now is the place's current hour, days start today", () => {
  // 08:20 UTC = 14:05 in Kathmandu (+5:45).
  const nowMs = Date.UTC(2026, 10, 25, 8, 20);
  assert.equal(placeHourKey(nowMs, 20700), "2026-11-25T14");
  const view = buildWeatherView(data, nowMs, text);
  assert.equal(view.now?.temperature, "19.6°");
  assert.equal(view.now?.glyph.icon, "overcast-day");
  assert.equal(view.now?.range[1]?.value, "21°");
  assert.equal(view.now?.range[1]?.label, "weather.today_max");
  const hours = view.hourGroups.flatMap((g) => g.hours);
  assert.equal(hours.length, 2);
  assert.equal(hours[0]?.time, "weather.now");
  assert.equal(hours[1]?.temperature, "–");
  assert.equal(hours[1]?.glyph.icon, "thunderstorms-day-rain");
  assert.deepEqual(view.days.map((d) => d.date), ["2026-11-25", "2026-11-26"]);
  assert.equal(view.days[0]?.weekday, "weather.today");
  assert.equal(view.days[1]?.weekday, "weather.tomorrow");
  // BS by default; AD when the reader's calendar is AD.
  assert.match(view.days[1]!.dateLabel, /^\d+ Mangsir$/);
  const ad = buildWeatherView(data, nowMs, text, "ad");
  assert.equal(ad.days[1]!.dateLabel, "26 November");
});

test("compass, UV bands and filters", () => {
  assert.deepEqual([0, 22, 200, 350].map(compassPoint), ["N", "NNE", "SSW", "N"]);
  assert.deepEqual([1, 4, 7, 10, 12].map(uvLevel), ["low", "moderate", "high", "very_high", "extreme"]);
  assert.deepEqual(hourlyRows("wind"), ["wind", "gust"]);
});

test("no data → empty view", () => {
  assert.equal(buildWeatherView(undefined, 0, text).now, null);
});

test("moon phase from our own sky: full on 25 Nov 2026, last quarter next on 1 Dec", async () => {
  const { moonPhaseAt, nextPrincipalPhase } = await import("../src/weather/moon");
  const t = Date.UTC(2026, 10, 25, 8);
  assert.equal(moonPhaseAt(t), "full");
  const next = nextPrincipalPhase(t);
  assert.equal(next.key, "last_quarter");
  // Actual: 2026-12-01 06:08 UTC.
  assert.ok(Math.abs(next.ms - Date.UTC(2026, 11, 1, 6, 8)) < 90 * 60_000);
});

test("the Moon's lit share: full near 1, new near 0, quarter near a half", async () => {
  const { moonLitAt } = await import("../src/weather/moon");
  assert.ok(moonLitAt(Date.UTC(2026, 10, 24, 14)) > 0.99); // full, 24 Nov 2026 14:53 UTC
  assert.ok(moonLitAt(Date.UTC(2026, 11, 9, 0, 52)) < 0.01); // new, 9 Dec 2026
  assert.ok(Math.abs(moonLitAt(Date.UTC(2026, 11, 1, 6, 8)) - 0.5) < 0.03); // last quarter
});

test("rain never shows a dash", () => {
  const view = buildWeatherView(data, Date.UTC(2026, 10, 25, 8, 20), text);
  assert.equal(view.days[0]?.rainAmount, 'weather.mm:{"amount":"0"}');
  assert.equal(view.hourGroups[0]?.hours[0]?.rainMm, "0");
});

test("a stale `current` block is ignored: now is read between the hours", () => {
  const nowMs = Date.UTC(2026, 10, 25, 8, 35); // 14:20 in Kathmandu
  const stale = {
    ...data,
    forecast: {
      ...data.forecast,
      current: { ...data.forecast.hourly, time: "2026-11-25T12:45", temperature_2m: 30, apparent_temperature: 30, relative_humidity_2m: 1, is_day: 1, precipitation: 0, weather_code: 0, wind_speed_10m: 1, wind_direction_10m: 0, wind_gusts_10m: 1 },
    },
  } as unknown as WeatherForecastResponse;
  // 14:00 19.6 → 15:00 null: falls back to 14:00's value, not the 12:45 reading of 30°.
  assert.equal(buildWeatherView(stale, nowMs, text).now?.temperature, "19.6°");
  const fresh = { ...stale, forecast: { ...stale.forecast, current: { ...stale.forecast.current!, time: "2026-11-25T14:15" } } };
  assert.equal(buildWeatherView(fresh, nowMs, text).now?.temperature, "30.0°");
});

test("place ids are stable per city or ~1 km cell", async () => {
  const { placeId } = await import("../src/weather/use-weather-places");
  assert.equal(placeId({ city_id: 2172517 }), "city:2172517");
  assert.equal(placeId({ lat: -37.9167, lon: 145.1167 }), "geo:-37.92,145.12");
});

test("units: °F, mph and inches convert from the server's °C, km/h and mm", () => {
  const nowMs = Date.UTC(2026, 10, 25, 8, 35);
  const c = buildWeatherView(data, nowMs, text);
  const f = buildWeatherView(data, nowMs, text, "bs", { temp: "f", wind: "mph", rain: "in" });
  // 19.6 °C = 67.3 °F
  assert.equal(c.now?.temperature, "19.6°");
  assert.equal(f.now?.temperature, "67.3°");
});

test("place clock reads the place's wall time", async () => {
  const { placeClock } = await import("../src/weather/use-weather-page");
  const at = Date.UTC(2026, 10, 25, 9, 39); // 20:39 in Sydney (+11)
  assert.equal(placeClock(at, 11 * 3600, "en", String), "8:39 pm");
  assert.equal(placeClock(at, 11 * 3600, "ne", String), "20:39");
});

test("daylightAt: dark outside sunrise-sunset, brightest at midday", () => {
  const at = (hm: string) => Date.parse(`2026-11-25T${hm}:00Z`);
  const [rise, set] = ["2026-11-25T06:00", "2026-11-25T18:00"];
  assert.equal(daylightAt(at("05:00"), rise, set), 0);
  assert.equal(daylightAt(at("19:00"), rise, set), 0);
  assert.ok(Math.abs(daylightAt(at("12:00"), rise, set) - 1) < 1e-9);
  assert.ok(Math.abs(daylightAt(at("09:00"), rise, set) - Math.SQRT1_2) < 1e-9);
  assert.equal(daylightAt(at("12:00"), undefined, null), 0);
});

test("saved places: Kathmandu is pinned first on old and empty lists, once", async () => {
  const { parseSavedPlaces, KATHMANDU_ID } = await import("../src/weather/use-weather-places");
  assert.deepEqual(parseSavedPlaces(null).places.map((p) => p.id), [KATHMANDU_ID]);
  const old = JSON.stringify({ places: [{ id: "city:1", label: "Pokhara, NP", params: { city_id: 1 } }], primaryId: "city:1" });
  const migrated = parseSavedPlaces(old);
  assert.deepEqual(migrated.places.map((p) => p.id), [KATHMANDU_ID, "city:1"]);
  assert.equal(migrated.primaryId, "city:1");
  assert.equal(parseSavedPlaces(JSON.stringify(migrated)).places.length, 2);
  // A Kathmandu saved earlier under its own id (coordinates) is the pinned one; the copy an earlier
  // version added is dropped, and the user's primary stays.
  const own = { id: "geo:27.71,85.32", label: "Kathmandu, NP", params: { lat: 27.71, lon: 85.32 } };
  const doubled = parseSavedPlaces(JSON.stringify({ places: [migrated.places[0], own], primaryId: own.id }));
  assert.deepEqual(doubled.places.map((p) => p.id), [own.id]);
  assert.equal(doubled.primaryId, own.id);
  assert.deepEqual(parseSavedPlaces(JSON.stringify({ places: [own], primaryId: "here" })).places.map((p) => p.id), [own.id]);
});

test("saved places: one place saved under two ids shows once (the primary kept)", async () => {
  const { parseSavedPlaces, samePlace } = await import("../src/weather/use-weather-places");
  const local = { id: "geo:27.43,85.03", label: "Hetauda, NP", params: { lat: 27.4333, lon: 85.0333 } };
  const geonames = { id: "city:1283582", label: "Hetauda, NP", params: { city_id: 1283582, lat: 27.4284, lon: 85.0322 } };
  assert.ok(samePlace(local.params, geonames.params));
  const both = parseSavedPlaces(JSON.stringify({ places: [local, geonames], primaryId: geonames.id }));
  assert.deepEqual(both.places.filter((p) => p.label.startsWith("Hetauda")).map((p) => p.id), [geonames.id]);
  assert.equal(both.primaryId, geonames.id);
  assert.ok(!samePlace({ lat: 27.43, lon: 85.03 }, { lat: 28.21, lon: 83.99 }));
  assert.ok(samePlace({ city_id: 1283240 }, { lat: 27.7172, lon: 85.324 })); // Kathmandu by id vs by coordinates
});

test("saved places: Lalitpur next to Kathmandu is its own place (kept, removable, not merged)", async () => {
  const { parseSavedPlaces, samePlace, isKathmandu } = await import("../src/weather/use-weather-places");
  const lalitpur = { id: "geo:27.68,85.33", label: "Lalitpur, NP", params: { lat: 27.6833, lon: 85.3333 } };
  const nepalListKathmandu = { lat: 27.7, lon: 85.3167 };
  const saved = parseSavedPlaces(JSON.stringify({ places: [{ id: "city:1283240", label: "Kathmandu, NP", params: { city_id: 1283240 } }, lalitpur] }));
  assert.deepEqual(saved.places.map((p) => p.label), ["Kathmandu, NP", "Lalitpur, NP"]);
  assert.ok(!isKathmandu(lalitpur)); // so it can be deleted
  assert.ok(!samePlace(lalitpur.params, nepalListKathmandu));
  assert.ok(!samePlace(lalitpur.params, { city_id: 1283240 }));
  assert.ok(samePlace({ city_id: 1283240 }, nepalListKathmandu));
  assert.ok(!samePlace({ city_id: 1, lat: 27.7, lon: 85.3 }, { city_id: 2, lat: 27.7, lon: 85.3 }));
});
