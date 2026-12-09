/**
 * The /learn/sayana-nirayana-year page's astronomy: the lengths of the
 * tropical, sidereal and Surya Siddhanta years, precession, the gap between
 * the years and how it builds up, the ayanamsha conventions, and sankranti
 * (sidereal solar ingress) instants. Pure functions, tested in
 * test/solar-year.test.ts; the 3D scene and every readout read only these.
 *
 * Reference values and epoch (all mean values; none is a timeless constant):
 * - Mean tropical year: Laskar (1986), J2000.0, with its change per century.
 *   365.2421897 d = 365 d 5 h 48 m 45.2 s at J2000, shortening ~0.53 s a century.
 * - Sidereal year: 365.256363004 d = 365 d 6 h 9 m 9.8 s (J2000; Simon et al.
 *   1994). It changes by under a millisecond a century, so it is held fixed.
 * - General precession in longitude: IAU 2006 (Capitaine et al. 2003),
 *   5028.796195″ per Julian century + 1.1054348″ T², i.e. 50.288″ a year now.
 * - Surya Siddhanta year: 1,577,917,828 civil days ÷ 4,320,000 revolutions
 *   in a mahayuga (Burgess I.34, I.37) = 365.258756 d.
 * - Time scale: civil UT for T. ΔT (about a minute today) moves none of
 *   these by a visible amount.
 */
import { ayanamshaFor, type DrikAyanamsha } from "../astronomy/ayanamsha-modes";
import { suryaLongitude } from "../astronomy/surya-formulas";
import { julianDay } from "../astronomy/sky3d/orbital-model";
import { obliquityAt, sunLongitude, wrap360 } from "./celestial-sphere";

const DAY = 86400000;
/** Arcseconds in a full turn. */
const TURN_ARCSEC = 1296000;

/** Julian centuries from J2000.0 (UT). */
export const centuriesOf = (date: Date) => (julianDay(date) - 2451545) / 36525;
/** Julian centuries from J2000.0 at the middle of a calendar year. */
export const centuriesOfYear = (year: number) => (year + 0.5 - 2000) / 100;

/** Mean tropical year, days, at `T` centuries from J2000 (Laskar 1986). */
export const tropicalYearDays = (T = 0) => 365.2421896698 - 6.15359e-6 * T - 7.29e-10 * T * T + 2.64e-10 * T * T * T;
/** Mean sidereal year, days (J2000). */
export const SIDEREAL_YEAR_DAYS = 365.256363004;
/** The Surya Siddhanta's year: civil days per solar revolution in a mahayuga. */
export const SURYA_YEAR_DAYS = 1577917828 / 4320000;
/** Sidereal minus tropical year, days. */
export const yearGapDays = (T = 0) => SIDEREAL_YEAR_DAYS - tropicalYearDays(T);

/** Beyond this many centuries the IAU 2006 series is not meant to be used. */
const SERIES_LIMIT = 30;

/**
 * General precession in longitude since J2000, arcseconds (IAU 2006, the
 * leading terms). Past ±3000 years it carries on at the rate of the series'
 * edge: a picture of the long cycle, not an ephemeris.
 */
export function precessionArcsec(T: number): number {
  const series = (t: number) => 5028.796195 * t + 1.1054348 * t * t;
  if (Math.abs(T) <= SERIES_LIMIT) return series(T);
  const edge = Math.sign(T) * SERIES_LIMIT;
  return series(edge) + precessionRateArcsecPerYear(edge) * 100 * (T - edge);
}
export const precessionDeg = (T: number) => precessionArcsec(T) / 3600;
/** How far the equinox slides along the ecliptic in a year, arcseconds. */
export const precessionRateArcsecPerYear = (T = 0) => (5028.796195 + 2.2108696 * Math.max(-SERIES_LIMIT, Math.min(SERIES_LIMIT, T))) / 100;
/** One full precession cycle at today's rate, years. */
export const precessionPeriodYears = (T = 0) => TURN_ARCSEC / precessionRateArcsecPerYear(T);

/**
 * The gap the precession rate predicts: in one sidereal year the equinox
 * slides p″ to meet the Sun, so the tropical year is short by that fraction
 * of a sidereal year. Agrees with {@link yearGapDays} to a fraction of a second.
 */
export const gapFromPrecessionDays = (T = 0) => (SIDEREAL_YEAR_DAYS * precessionRateArcsecPerYear(T)) / TURN_ARCSEC;

/** Days split into whole days, hours, minutes and seconds (seconds keep their fraction). */
export function splitDays(days: number): { d: number; h: number; m: number; s: number } {
  const sign = days < 0 ? -1 : 1;
  let rest = Math.abs(days) * 86400;
  const d = Math.floor(rest / 86400);
  rest -= d * 86400;
  const h = Math.floor(rest / 3600);
  rest -= h * 3600;
  const m = Math.floor(rest / 60);
  return { d: sign * d, h, m, s: rest - m * 60 };
}

export interface Accumulation {
  years: number;
  /** Total time the two years have drifted apart. */
  gapDays: number;
  gapMinutes: number;
  /** How far the equinox has slid against the stars, deg. */
  angleDeg: number;
  /** Years for one whole day of drift. */
  yearsPerDay: number;
  /** Years for one degree of drift. */
  yearsPerDegree: number;
}

/**
 * The tropical and sidereal years over `years` years from the middle of
 * `fromYear`: the time between them adds up (the gap's slow change taken at
 * the span's midpoint, exact for a linear change) and so does the angle.
 */
export function accumulate(years: number, fromYear = 2026): Accumulation {
  const T0 = centuriesOfYear(fromYear);
  const T1 = T0 + years / 100;
  const gapDays = years * yearGapDays((T0 + T1) / 2);
  return {
    years,
    gapDays,
    gapMinutes: gapDays * 1440,
    angleDeg: (precessionArcsec(T1) - precessionArcsec(T0)) / 3600,
    yearsPerDay: 1 / yearGapDays(T0),
    yearsPerDegree: 3600 / precessionRateArcsecPerYear(T0),
  };
}

/* ── Frames ────────────────────────────────────────────────────────── */

/**
 * The star-fixed frame of the page's scene: longitudes on the ecliptic of
 * J2000, which the stars keep (the slow tilting of the ecliptic itself,
 * under 0.5″ a year, is left out). A tropical longitude of date is carried
 * there by taking off the precession since J2000.
 */
export const starFrameLongitude = (tropicalLon: number, date: Date) => wrap360(tropicalLon - precessionDeg(centuriesOf(date)));
/** Where the vernal equinox of date points in the star-fixed frame, deg. */
export const equinoxStarAngle = (date: Date) => wrap360(-precessionDeg(centuriesOf(date)));

/** Earth's heliocentric longitude, tropical, of date (opposite the Sun's geocentric one). */
export const earthTropicalLongitude = (date: Date) => wrap360(sunLongitude(date) + 180);

/**
 * The north celestial pole in the star-fixed frame: always 90° behind the
 * equinox and (90° − obliquity) above the ecliptic, so as the equinox slides
 * the pole walks a circle round the ecliptic pole.
 */
export function poleStarFrame(date: Date, eps = obliquityAt(date)): { lon: number; lat: number } {
  return { lon: wrap360(90 - precessionDeg(centuriesOf(date))), lat: 90 - eps };
}

/* ── Ayanamsha conventions ─────────────────────────────────────────── */

export const AYANAMSHA_MODES: readonly DrikAyanamsha[] = ["lahiri", "true_citra", "raman", "kp", "true_pushya"];
export type { DrikAyanamsha };

/** The ayanamsha of a convention at an instant, deg. */
export const ayanamshaOf = (mode: DrikAyanamsha, date: Date) => ayanamshaFor(mode, julianDay(date));
/** Sidereal longitude = tropical − ayanamsha, folded into 0–360°. */
export const siderealLongitude = (tropicalLon: number, ayanamsha: number) => wrap360(tropicalLon - ayanamsha);
/** The Sun's sidereal longitude under a convention, deg. */
export const sunSidereal = (date: Date, mode: DrikAyanamsha = "lahiri") => siderealLongitude(sunLongitude(date), ayanamshaOf(mode, date));

/* ── Ingresses (sankranti) and year returns ─────────────────────────── */

/**
 * The first instant at or after `fromMs` when a longitude that grows about a
 * degree a day reaches `target`: whole-day steps until the gap wraps past
 * zero, then bisection to well under a second.
 */
export function nextCrossing(lonAt: (ms: number) => number, target: number, fromMs: number): number {
  const ahead = (ms: number) => wrap360(target - lonAt(ms));
  let lo = fromMs;
  let gap = ahead(lo);
  let hi = lo + DAY;
  for (let i = 0; i < 400 && ahead(hi) < gap && ahead(hi) > 0; i++) {
    gap = ahead(hi);
    lo = hi;
    hi += DAY;
  }
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (ahead(mid) < 180 && ahead(mid) > 0) lo = mid;
    else hi = mid;
  }
  return hi;
}

/** The Sun's true sidereal longitude by the Surya Siddhanta's own arithmetic, deg. */
export const suryaSunLongitude = (date: Date) => suryaLongitude("sun", julianDay(date));

export type IngressSystem = "surya" | DrikAyanamsha;

const sunLonIn = (system: IngressSystem) =>
  system === "surya" ? (ms: number) => suryaSunLongitude(new Date(ms)) : (ms: number) => sunSidereal(new Date(ms), system);

/** The next sankranti into sign `sign` (0 = Mesha) after `from`, by the Surya Siddhanta or a modern ayanamsha. */
export const nextSankranti = (from: Date, sign: number, system: IngressSystem = "surya") => new Date(nextCrossing(sunLonIn(system), sign * 30, from.getTime()));

/** The latest sankranti into `sign` at or before `from`. */
export function previousSankranti(from: Date, sign: number, system: IngressSystem = "surya"): Date {
  let t = nextSankranti(new Date(from.getTime() - 380 * DAY), sign, system);
  for (let next = nextSankranti(new Date(t.getTime() + DAY), sign, system); next.getTime() <= from.getTime(); next = nextSankranti(new Date(t.getTime() + DAY), sign, system)) t = next;
  return t;
}

/** The twelve sankrantis of the solar year that begins at the Mesha sankranti `mesha`. */
export function sankrantisFrom(mesha: Date, system: IngressSystem = "surya"): Date[] {
  const out = [mesha];
  for (let k = 1; k < 12; k++) out.push(nextSankranti(new Date(out[k - 1]!.getTime() + DAY), k, system));
  return out;
}

/**
 * The Nepal civil day holding an instant, as a Date at UTC midnight (the form
 * the BS converter reads by UTC parts, whatever the reader's time zone).
 * `tzMin` is Nepal's offset of the era: +5:45 since 1986.
 */
export function nepalCivilDay(ms: number, tzMin = 345): Date {
  const local = new Date(ms + tzMin * 60000);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
}

/** The lunar tithi (1–30, 1–15 shukla) by the Surya Siddhanta's Sun and Moon. */
export function suryaTithi(date: Date): number {
  const jd = julianDay(date);
  return Math.floor(wrap360(suryaLongitude("moon", jd) - suryaLongitude("sun", jd)) / 12) + 1;
}

/** The measured return of the Sun to its longitude at `from`: tropical (the moving equinox) or sidereal (the stars, Lahiri). */
export function measuredYear(from: Date, frame: "tropical" | "sidereal"): Date {
  const lonAt = frame === "tropical" ? (ms: number) => sunLongitude(new Date(ms)) : (ms: number) => sunSidereal(new Date(ms));
  return new Date(nextCrossing(lonAt, lonAt(from.getTime()), from.getTime() + 360 * DAY));
}
