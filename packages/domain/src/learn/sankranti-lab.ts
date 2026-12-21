/**
 * The numbers behind /learn/sankranti: when the Sun crosses each 30° sidereal
 * boundary, how long each solar month lasts, and how an instant becomes a
 * Nepali calendar day.
 *
 * One solar model for every number on the page: the learn pages' geocentric
 * **apparent** solar longitude (`sunLongitude`, Meeus ch. 25: true longitude
 * plus the main nutation term and −20.5″ aberration, ecliptic of date, about
 * 0.01° ≈ 15 minutes of ingress time from the Swiss Ephemeris). The sidereal
 * longitude subtracts the chosen convention's ayanamsha exactly once
 * (`ayanamshaAt`, IAU 2006 precession of each fixed zero point). The Surya
 * Siddhanta — the system the official Nepali patro is computed in — reads its
 * own sidereal Sun from the text's arithmetic (`suryaSunLongitude`).
 *
 * Every ingress is a bracketed root search (`nextCrossing`: whole-day steps
 * until the target is passed, then 40 bisections, ≪ 1 s), never "a degree a
 * day". Instants are UTC ms; local days are formatted from them afterwards.
 */
import { adToBS, bsToAdOrNull, type BikramSambatDate } from "../calendar/bs-calendar";
import { angleDiff, sunLongitude, wrap360 } from "./celestial-sphere";
import { AYAN_SYSTEMS, ayanamshaAt, meanDays, type AyanSystem } from "./ayanamsha-lab";
import { RASHI_SPAN, degreeInRashi, rashiIndex } from "./rashi-zodiac";
import { seasonEvents, sunTimes, type SeasonEvent } from "./seasons";
import { nextCrossing, suryaSunLongitude } from "./solar-year";

export { meanDays, wrap360 };
export type { SeasonEvent };

export const DAY = 86400000;

/** The page's systems: three modern ayanamshas and the Surya Siddhanta (the official patro's reckoning). */
export const SANK_SYSTEMS = [...AYAN_SYSTEMS, "surya"] as const;
export type SankSystem = AyanSystem | "surya";

/** The twelve boundaries, sidereal deg: 0°, 30° … 330°. Index k opens rashi k (0 = Mesha). */
export const SANKRANTI_BOUNDARIES: readonly number[] = Array.from({ length: 12 }, (_, k) => k * RASHI_SPAN);

/** Kathmandu, for sunrise and sunset. */
export const KATHMANDU = { lat: 27.7172, lon: 85.324 } as const;

/**
 * Nepal's clock offset of the era, minutes east of UTC: +5:45 from 1986,
 * +5:30 from 1920, local mean time of Kathmandu (+5:41:16) before that.
 */
export function nepalTzMin(ms: number): number {
  if (ms >= Date.UTC(1986, 0, 1) - 330 * 60000) return 345;
  if (ms >= Date.UTC(1920, 0, 1) - 341.2667 * 60000) return 330;
  return 341 + 16 / 60;
}

/* ── One Sun, two longitudes ───────────────────────────────────────── */

/** The Sun's sidereal longitude in a system, deg in [0, 360). */
export function siderealSun(ms: number, sys: SankSystem): number {
  const d = new Date(ms);
  return sys === "surya" ? wrap360(suryaSunLongitude(d)) : wrap360(sunLongitude(d) - ayanamshaAt(sys, d));
}

/** The gap between the two zero points at an instant, deg (for the Surya Siddhanta: the effective gap, tropical − its sidereal Sun). */
export function ayanamshaOfSystem(ms: number, sys: SankSystem): number {
  return sys === "surya" ? angleDiff(sunLongitude(new Date(ms)), suryaSunLongitude(new Date(ms))) : ayanamshaAt(sys, new Date(ms));
}

/** The first instant at or after `fromMs` when the Sun's sidereal longitude reaches boundary `k` (0 = Mesha, 0°). */
export const nextSankrantiMs = (k: number, fromMs: number, sys: SankSystem) => nextCrossing((ms) => siderealSun(ms, sys), ((k % 12) + 12) % 12 * RASHI_SPAN, fromMs);

/** The first instant at or after `fromMs` when the Sun's tropical longitude reaches `target` deg. */
export const nextTropicalMs = (target: number, fromMs: number) => nextCrossing((ms) => sunLongitude(new Date(ms)), target, fromMs);

export interface SunState {
  ms: number;
  tropical: number;
  sidereal: number;
  ayanamsha: number;
  rashi: number;
  degInRashi: number;
  /** The boundary ahead, deg (30 × (rashi + 1), 360 shown as 0). */
  nextBoundary: number;
  /** Arc left to it, deg. */
  toNextDeg: number;
  /** The sankranti that opened this month and the one that closes it, UTC ms. */
  startMs: number;
  endMs: number;
  elapsedDays: number;
  remainingDays: number;
}

/** Everything the page reads about the Sun at one instant, from one ephemeris and one ayanamsha. */
export function sunState(ms: number, sys: SankSystem): SunState {
  const tropical = wrap360(sunLongitude(new Date(ms)));
  const sidereal = siderealSun(ms, sys);
  const rashi = rashiIndex(sidereal);
  const endMs = nextSankrantiMs(rashi + 1, ms, sys);
  // The month began ~30 days back; search from 35 days back for this rashi's own boundary.
  const startMs = nextSankrantiMs(rashi, ms - 35 * DAY, sys);
  return {
    ms,
    tropical,
    sidereal,
    ayanamsha: ayanamshaOfSystem(ms, sys),
    rashi,
    degInRashi: degreeInRashi(sidereal),
    nextBoundary: ((rashi + 1) % 12) * RASHI_SPAN,
    toNextDeg: RASHI_SPAN - degreeInRashi(sidereal),
    startMs,
    endMs,
    elapsedDays: (ms - startMs) / DAY,
    remainingDays: (endMs - ms) / DAY,
  };
}

/* ── A year of sankrantis ──────────────────────────────────────────── */

export interface Sankranti {
  /** Rashi entered (0 = Mesha). */
  rashi: number;
  ms: number;
  /** Tropical longitude at the ingress, deg (the sidereal one is 30 × rashi by definition). */
  tropical: number;
  /** Until the next sankranti (the length of the solar month it opens), ms. */
  monthMs: number;
}

const yearCache = new Map<string, Sankranti[]>();

/**
 * The twelve sankrantis of the solar year that begins with the Mesha
 * sankranti in Gregorian `year`, Mesha first; each with the length of the
 * month it opens (to the next ingress, so the last runs to next year's Mesha).
 */
export function sankrantiYear(year: number, sys: SankSystem): Sankranti[] {
  const key = `${sys}:${year}`;
  const hit = yearCache.get(key);
  if (hit) return hit;
  const start = Date.UTC(2000, 1, 15);
  const from = new Date(start);
  from.setUTCFullYear(year);
  const times: number[] = [nextSankrantiMs(0, from.getTime(), sys)];
  for (let k = 1; k <= 12; k++) times.push(nextSankrantiMs(k, times[k - 1]! + 20 * DAY, sys));
  const out = times.slice(0, 12).map((ms, k) => ({ rashi: k, ms, tropical: wrap360(sunLongitude(new Date(ms))), monthMs: times[k + 1]! - ms }));
  if (yearCache.size > 64) yearCache.clear();
  yearCache.set(key, out);
  return out;
}

/** A month length as days, hours and minutes. */
export function splitDuration(ms: number): { d: number; h: number; m: number } {
  const totalMin = Math.round(ms / 60000);
  return { d: Math.floor(totalMin / 1440), h: Math.floor((totalMin % 1440) / 60), m: totalMin % 60 };
}

/* ── The four seasonal points, and the pairs the page compares ──────── */

/** The equinoxes and solstices of a Gregorian year (tropical 0°, 90°, 180°, 270°). */
export const seasonPoints = (year: number) => seasonEvents(year);

export interface PairGap {
  /** The tropical event (equinox or solstice), UTC ms. */
  tropicalMs: number;
  /** The sidereal ingress at the same numbered longitude, UTC ms. */
  siderealMs: number;
  /** Days between them (sidereal − tropical). */
  gapDays: number;
  /** The ayanamsha at the ingress, deg, and the days the mean Sun takes to cover it (illustrative). */
  ayanamsha: number;
  meanDays: number;
}

/**
 * A tropical event and the sidereal ingress at the same longitude in one
 * solar year: March equinox → Mesha (0°), June solstice → Karka (90°),
 * December solstice → Makara (270°, in the January after).
 */
export function pairGap(year: number, lon: 0 | 90 | 270, sys: SankSystem): PairGap {
  const ev: SeasonEvent = lon === 0 ? "march" : lon === 90 ? "june" : "december";
  const tropicalMs = seasonEvents(year)[ev].getTime();
  const siderealMs = nextSankrantiMs(lon / 30, tropicalMs, sys);
  const ayanamsha = ayanamshaOfSystem(siderealMs, sys);
  return { tropicalMs, siderealMs, gapDays: (siderealMs - tropicalMs) / DAY, ayanamsha, meanDays: meanDays(ayanamsha) };
}

/* ── The instant and the day ───────────────────────────────────────── */

export type DayPhase = "beforeSunrise" | "daytime" | "afterSunset";

export interface DayTimeline {
  instantMs: number;
  tzMin: number;
  /** The Nepal civil day holding the instant: its midnight and the next, UTC ms. */
  midnightMs: number;
  nextMidnightMs: number;
  sunriseMs: number | null;
  sunsetMs: number | null;
  phase: DayPhase;
  /** The civil day as a Date at UTC midnight (the form the BS converter reads). */
  civilDay: Date;
}

/** Where an instant sits in its Nepal civil day: midnight, sunrise, the instant, sunset, midnight (Kathmandu). */
export function dayTimeline(instantMs: number, tzMin = nepalTzMin(instantMs)): DayTimeline {
  const midnightMs = Math.floor((instantMs + tzMin * 60000) / DAY) * DAY - tzMin * 60000;
  const t = sunTimes(new Date(instantMs), KATHMANDU.lat, KATHMANDU.lon, tzMin);
  const sunriseMs = t.sunrise?.getTime() ?? null;
  const sunsetMs = t.sunset?.getTime() ?? null;
  const phase: DayPhase = sunriseMs !== null && instantMs < sunriseMs ? "beforeSunrise" : sunsetMs !== null && instantMs > sunsetMs ? "afterSunset" : "daytime";
  const local = new Date(instantMs + tzMin * 60000);
  return { instantMs, tzMin, midnightMs, nextMidnightMs: midnightMs + DAY, sunriseMs, sunsetMs, phase, civilDay: new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate())) };
}

export type OpeningRule = "civilDay" | "karkaBeforeSunrise" | "makaraAfterSunset";

export interface MonthOpening {
  timeline: DayTimeline;
  rule: OpeningRule;
  /** The day the rule gives the month's 1 gate, as a Date at UTC midnight. */
  openingDay: Date;
  /** That day in Bikram Sambat by the app's table, or null outside it. */
  bs: BikramSambatDate | null;
}

const bsOf = (d: Date): BikramSambatDate | null => {
  try {
    return adToBS(d);
  } catch {
    return null;
  }
};

/**
 * The day a solar month opens on by the rule the app's Bikram Sambat tables
 * are built with (`opening_day` in apps/rust/crates/calendar): the Nepal civil
 * day of the sankranti, except that a Karka entry before Kathmandu's sunrise
 * opens Shrawan the day before, and a Makara entry after sunset opens Magh the
 * day after. The tables apply it to the Surya Siddhanta's instant and its own
 * sunrise; this page applies it to whichever system is chosen, with the
 * learn pages' sunrise (−0.833°), so near a sunrise or sunset it can differ
 * from the printed patro by a day — the page says so and shows the table's own day.
 */
export function monthOpening(rashi: number, instantMs: number): MonthOpening {
  const timeline = dayTimeline(instantMs);
  let rule: OpeningRule = "civilDay";
  let shift = 0;
  if (rashi === 3 && timeline.phase === "beforeSunrise") {
    rule = "karkaBeforeSunrise";
    shift = -1;
  } else if (rashi === 9 && timeline.phase === "afterSunset") {
    rule = "makaraAfterSunset";
    shift = 1;
  }
  const openingDay = new Date(timeline.civilDay.getTime() + shift * DAY);
  return { timeline, rule, openingDay, bs: bsOf(openingDay) };
}

/** BS month (1 = Baisakh) a sidereal rashi opens: Mesha → Baisakh … Mina → Chaitra. */
export const bsMonthOfRashi = (rashi: number) => (rashi % 12) + 1;

/** The BS year whose Baisakh opens at the Mesha sankranti of Gregorian `year` (2026 → 2083). */
export const bsYearOfMesha = (year: number) => year + 57;

/**
 * The official table's 1 gate of the month a sankranti opens, as a Date at
 * UTC midnight, or null outside the table. Makara's Magh and the months after
 * belong to the same BS year, which by then runs in Gregorian `year + 1`.
 */
export function officialMonthStart(year: number, rashi: number): Date | null {
  return bsToAdOrNull(bsYearOfMesha(year), bsMonthOfRashi(rashi), 1);
}
