/**
 * The numbers behind /learn/sidereal-vs-tropical: one sky, two zero points.
 *
 * Every longitude here is geocentric and of date. A body's tropical (sayana)
 * longitude comes from the app's one learn-page sky model (`bodyAt`); its
 * sidereal (nirayana) longitude is that minus the ayanamsha of the chosen
 * convention at the same instant (`ayanamshaFor`: IAU 2006 precession of each
 * convention's fixed zero point, aligned with the Swiss Ephemeris). Nothing is
 * a hard-coded 24°. Pure and deterministic; the page draws what these return.
 */
import { ayanamshaFor, type DrikAyanamsha } from "../astronomy/ayanamsha-modes";
import { ascendantLongitude, angleDiff, julianDayOf, localSiderealDeg, obliquityAt, sunLongitude, wrap360 } from "./celestial-sphere";
import { RASHI_SPAN, nextIngress, rashiIndex, degreeInRashi, toSidereal } from "./rashi-zodiac";
import { SKY_BODIES, bodyAt, type SkyBody } from "./sky-rotation";
import { sunTimes } from "./seasons";

export type { DrikAyanamsha, SkyBody };
export { SKY_BODIES, toSidereal };

const DAY = 86400000;

/** The three conventions this page compares, Lahiri first. */
export const AYAN_SYSTEMS = ["lahiri", "raman", "kp"] as const satisfies readonly DrikAyanamsha[];
export type AyanSystem = (typeof AYAN_SYSTEMS)[number];

/* ── Time ──────────────────────────────────────────────────────────── */

/** 21 March (noon UT) of an astronomical year (0 = 1 BCE, −499 = 500 BCE). */
export function dateOfYear(year: number): Date {
  const d = new Date(Date.UTC(2000, 2, 21, 12));
  d.setUTCFullYear(Math.trunc(year));
  return d;
}

/**
 * The years the slider offers. IAU 2006 precession is built for a few
 * thousand years around 2000; inside {@link PRECISE_YEARS} the conventions
 * agree with the Swiss Ephemeris to well under an arcsecond (tested 1900–2100),
 * outside it the value is a model extrapolation and the page says so.
 */
export const HISTORY_YEARS = { from: -1000, to: 3000 } as const;
export const PRECISE_YEARS = { from: 1000, to: 3000 } as const;
export const isPreciseYear = (year: number) => year >= PRECISE_YEARS.from && year <= PRECISE_YEARS.to;

/* ── The ayanamsha ─────────────────────────────────────────────────── */

/** Ayanamsha of a convention, deg, signed: negative before its zero year (the raw angle wraps to ~359°). */
export const ayanamshaAt = (mode: DrikAyanamsha, date: Date) => angleDiff(ayanamshaFor(mode, julianDayOf(date)), 0);

/** How fast the ayanamsha grows at an instant, arcseconds per year (central difference over ±1 year). */
export function ayanamshaRate(mode: DrikAyanamsha, date: Date): number {
  const y = 365.25 * DAY;
  const a = ayanamshaAt(mode, new Date(date.getTime() - y));
  const b = ayanamshaAt(mode, new Date(date.getTime() + y));
  return ((b - a) / 2) * 3600;
}

/** The year a convention's two zeros coincided (ayanamsha = 0), by bisection. */
export function zeroYear(mode: DrikAyanamsha): number {
  let lo = -500;
  let hi = 1500;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (ayanamshaAt(mode, new Date(dateOfYear(2000).getTime() + (mid - 2000) * 365.2425 * DAY)) > 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

/** One convention at one instant, against Lahiri. */
export interface SystemRow {
  mode: AyanSystem;
  deg: number;
  /** This convention minus Lahiri, deg. */
  vsLahiri: number;
  rateArcsecYr: number;
}

export const compareSystems = (date: Date): SystemRow[] => {
  const lahiri = ayanamshaAt("lahiri", date);
  return AYAN_SYSTEMS.map((mode) => {
    const deg = ayanamshaAt(mode, date);
    return { mode, deg, vsLahiri: deg - lahiri, rateArcsecYr: ayanamshaRate(mode, date) };
  });
};

/* ── Rashi, nakshatra, pada ────────────────────────────────────────── */

/** 27 nakshatras × 13°20′ = 360°. */
export const NAKSHATRA_SPAN = 360 / 27;
/** 4 padas to a nakshatra: 108 × 3°20′ = 360°. */
export const PADA_SPAN = NAKSHATRA_SPAN / 4;

export interface Division {
  rashi: number;
  degInRashi: number;
  nakshatra: number;
  /** 1–4. */
  pada: number;
}

/** Where a sidereal longitude falls. A boundary belongs to the division it opens. */
export function divisionOf(siderealLon: number): Division {
  const l = wrap360(siderealLon);
  // The min guards 360 − ε rounding into a 28th nakshatra or a 109th pada.
  const padaIdx = Math.min(107, Math.floor(l / PADA_SPAN + 1e-9));
  return { rashi: rashiIndex(l), degInRashi: degreeInRashi(l), nakshatra: Math.floor(padaIdx / 4), pada: (padaIdx % 4) + 1 };
}

export const nakshatraRange = (k: number) => ({ from: k * NAKSHATRA_SPAN, to: (k + 1) * NAKSHATRA_SPAN });

/** Nakshatras that share some arc with a rashi (a 30° rashi touches three, holding 2¼ of them). */
export function nakshatrasInRashi(r: number): number[] {
  const from = r * RASHI_SPAN;
  const to = from + RASHI_SPAN;
  const out: number[] = [];
  for (let k = 0; k < 27; k++) {
    const n = nakshatraRange(k);
    if (n.from < to - 1e-9 && n.to > from + 1e-9) out.push(k);
  }
  return out;
}

/** Rashis a nakshatra lies in (one, or two when a rashi boundary cuts it). */
export function rashisOfNakshatra(k: number): number[] {
  const { from, to } = nakshatraRange(k);
  const a = rashiIndex(from);
  const b = rashiIndex(to - 1e-9);
  return a === b ? [a] : [a, b];
}

/* ── One planet, two readings ──────────────────────────────────────── */

export interface Reading {
  body: SkyBody;
  tropical: number;
  sidereal: number;
  ayanamsha: number;
  trop: Division;
  sid: Division;
}

/** A body's longitude in both frames at one instant, from one ephemeris and one ayanamsha. */
export function readingOf(body: SkyBody, date: Date, mode: DrikAyanamsha): Reading {
  const tropical = bodyAt(body, date).lon;
  const ayanamsha = ayanamshaAt(mode, date);
  const sidereal = toSidereal(tropical, ayanamsha);
  return { body, tropical, sidereal, ayanamsha, trop: divisionOf(tropical), sid: divisionOf(sidereal) };
}

/** Every body at once (one instant, one convention). */
export const readingsAt = (date: Date, mode: DrikAyanamsha) => SKY_BODIES.map((b) => readingOf(b, date, mode));

/** The sidereal rashi each of the three conventions gives a body at an instant. */
export function rashiBySystem(body: SkyBody, date: Date): Record<AyanSystem, number> {
  const trop = bodyAt(body, date).lon;
  return Object.fromEntries(AYAN_SYSTEMS.map((m) => [m, rashiIndex(trop - ayanamshaAt(m, date))])) as Record<AyanSystem, number>;
}

/** True when the three conventions disagree on a body's sidereal rashi. */
export const systemsDisagree = (body: SkyBody, date: Date) => new Set(Object.values(rashiBySystem(body, date))).size > 1;

/**
 * The first instant after `fromMs` when the conventions put a body in
 * different rashis, or null if none comes within the search span. Never
 * forced: it only reports what the sky does. Steps and span suit the body:
 * the Moon crosses a boundary in hours, Saturn takes years.
 */
export function nextDisagreement(body: SkyBody, fromMs: number): number | null {
  const [step, maxDays] = body === "moon" ? [DAY / 24, 60] : body === "sun" || body === "mercury" || body === "venus" ? [DAY / 8, 400] : [DAY / 2, 4000];
  for (let t = fromMs + step; t <= fromMs + maxDays * DAY; t += step) if (systemsDisagree(body, new Date(t))) return t;
  return null;
}

/* ── Angles and days ───────────────────────────────────────────────── */

/** The Sun's mean motion along the ecliptic, deg per day (360° in a sidereal year of 365.25636 d). */
export const MEAN_SUN_DEG_PER_DAY = 360 / 365.256363;

/** An angle as the days the mean Sun takes to cover it: illustrative, not a calendar conversion. */
export const meanDays = (deg: number) => deg / MEAN_SUN_DEG_PER_DAY;

/**
 * The real gap, days, between the Sun entering tropical sign `k` and entering
 * sidereal sign `k` (the next one after it) in a given year: what the
 * illustrative "≈ 24 days" is in that season, under that convention.
 */
export function ingressGapDays(year: number, k: number, mode: DrikAyanamsha): number {
  const start = dateOfYear(year).getTime() - 120 * DAY + k * 30 * DAY;
  const trop = nextIngress(k * RASHI_SPAN, start, "tropical", mode);
  const sid = nextIngress(k * RASHI_SPAN, trop, "sidereal", mode);
  return (sid - trop) / DAY;
}

/* ── Sunrise and the lagna ─────────────────────────────────────────── */

export interface SunriseLagna {
  sunrise: Date;
  sunSidereal: number;
  lagnaSidereal: number;
  /** Lagna − Sun, deg in (−180, 180]: negative when the rising point is still behind the Sun. */
  lead: number;
  sameRashi: boolean;
}

/**
 * The Sun's and the rising point's sidereal longitudes at apparent sunrise
 * (upper limb, refraction: −0.833°), from one solar model, one obliquity and
 * one ayanamsha. At that moment the Sun's centre is still below the geometric
 * horizon, and ecliptic points rise in order of longitude, so the point on the
 * horizon is a little *behind* the Sun (about 1°, more at high latitudes):
 * for a day or two after each sankranti the sunrise lagna is still the old sign.
 * Null where the Sun does not rise that day.
 */
export function sunriseLagna(date: Date, lat: number, lonEast: number, tzMin: number, mode: DrikAyanamsha): SunriseLagna | null {
  const rise = sunTimes(date, lat, lonEast, tzMin).sunrise;
  if (!rise) return null;
  const asc = ascendantLongitude(localSiderealDeg(rise, lonEast), lat, obliquityAt(rise));
  if (asc === null) return null;
  const ayan = ayanamshaAt(mode, rise);
  const sunSidereal = toSidereal(sunLongitude(rise), ayan);
  const lagnaSidereal = toSidereal(asc, ayan);
  return { sunrise: rise, sunSidereal, lagnaSidereal, lead: angleDiff(lagnaSidereal, sunSidereal), sameRashi: rashiIndex(sunSidereal) === rashiIndex(lagnaSidereal) };
}

/* ── Full Moon and the month's name ────────────────────────────────── */

/**
 * The traditional naming nakshatra of each lunar month, Chaitra first: the
 * month is named from the nakshatra the full Moon falls in or near (Chitra →
 * Chaitra, Vishakha → Vaishakha …). Indices into the 27 (0 = Ashvini).
 */
export const MONTH_NAKSHATRAS: readonly (readonly number[])[] = [[13], [15], [17], [19, 20], [21], [24, 25], [0], [2], [4], [7], [9], [10, 11]];

const elongation = (ms: number) => wrap360(bodyAt("moon", new Date(ms)).lon - bodyAt("sun", new Date(ms)).lon);

/** The first full Moon (Moon 180° from the Sun) at or after `fromMs`, UTC ms. */
export function nextFullMoon(fromMs: number): number {
  let lo = fromMs;
  // The elongation grows ~12°/day; step half-days until it passes 180°.
  while (!(elongation(lo) < 180 && elongation(lo + DAY / 2) >= 180)) lo += DAY / 2;
  let hi = lo + DAY / 2;
  while (hi - lo > 60000) {
    const mid = (lo + hi) / 2;
    if (elongation(mid) < 180) lo = mid;
    else hi = mid;
  }
  return hi;
}

export interface FullMoonInfo {
  ms: number;
  moonSidereal: number;
  sunSidereal: number;
  nakshatra: number;
  /** The lunar month (0 = Chaitra) whose naming nakshatra is nearest the full Moon. */
  month: number;
  /** Arc from the full Moon to the nearest naming nakshatra's span, deg (0 = inside it). */
  offNaming: number;
}

const distToSpan = (lon: number, k: number) => {
  const { from, to } = nakshatraRange(k);
  if (lon >= from && lon < to) return 0;
  return Math.min(Math.abs(angleDiff(lon, from)), Math.abs(angleDiff(lon, to)));
};

/** The next full Moon after `fromMs`, where it stands among the nakshatras, and the month name that implies. */
export function fullMoonInfo(fromMs: number, mode: DrikAyanamsha): FullMoonInfo {
  const ms = nextFullMoon(fromMs);
  const d = new Date(ms);
  const ayan = ayanamshaAt(mode, d);
  const moonSidereal = toSidereal(bodyAt("moon", d).lon, ayan);
  const sunSidereal = toSidereal(bodyAt("sun", d).lon, ayan);
  let month = 0;
  let off = Infinity;
  MONTH_NAKSHATRAS.forEach((ks, m) => {
    const o = Math.min(...ks.map((k) => distToSpan(moonSidereal, k)));
    if (o < off) {
      off = o;
      month = m;
    }
  });
  return { ms, moonSidereal, sunSidereal, nakshatra: divisionOf(moonSidereal).nakshatra, month, offNaming: off };
}
