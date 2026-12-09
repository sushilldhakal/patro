/**
 * The celestial-sphere page's astronomy: one pure model every section of
 * /learn/celestial-sphere draws from (no three.js, no React; tested in
 * test/celestial-sphere.test.ts).
 *
 * Frames. Every vector here is a unit vector in the **equatorial frame of
 * date**: +x toward the First Point of Aries (RA 0h), +z toward the north
 * celestial pole, +y toward RA 6h. Ecliptic directions are the same vectors
 * turned by the obliquity ε about +x.
 *
 * Assumptions, stated once:
 * - Time scale: civil UT stands in for UT1 (|UT1 − UTC| < 0.9 s, which moves
 *   the lagna by under 0.01°). ΔT is not needed: sidereal time is a UT quantity.
 * - Sidereal time is the IAU 1982 *mean* GMST (Meeus 12.4); nutation (the
 *   equation of the equinoxes, ≤ 1.2 s) is left out.
 * - Obliquity is Laskar's mean ε of date ({@link obliquity}); the equinox is the
 *   mean equinox of date, so precession is built in through ε and GMST and no
 *   J2000 star catalogue positions are used.
 * - The ascendant is solved exactly as the eastern intersection of the ecliptic
 *   with the true (geocentric, unrefracted) horizon — not from the Sun's place
 *   and not from a fixed two-hours-per-sign rotation.
 * - The nirayana (sidereal) lagna subtracts the Lahiri ayanamsha of date.
 */

import { ayanamshaFor } from "../astronomy/ayanamsha-modes";
import { gmstDeg, obliquity } from "../astronomy/sky3d/horizon";
import { julianDay } from "../astronomy/sky3d/orbital-model";

export { equatorialToAltAz, eclipticToEquatorial, equatorialToecliptic, obliquity } from "../astronomy/sky3d/horizon";

const RAD = Math.PI / 180;
export type Vec3 = [number, number, number];

/** Seconds in one sidereal day (Earth's turn against the stars). */
export const SIDEREAL_DAY_SECONDS = 86164.0905;
/** Seconds in one mean solar day. */
export const SOLAR_DAY_SECONDS = 86400;
/** The textbook tilt between the equator and the ecliptic at J2000. */
export const OBLIQUITY_J2000 = 23.4392911;

export const wrap360 = (d: number) => ((d % 360) + 360) % 360;
const wrap180 = (d: number) => wrap360(d + 180) - 180;

/* ── Time ──────────────────────────────────────────────────────────── */

export const julianDayOf = julianDay;
/** Mean obliquity of date, deg. */
export const obliquityAt = (date: Date) => obliquity(julianDay(date) - 2451545);
/** Greenwich mean sidereal time, deg (0–360; 15° = 1 h). */
export const greenwichSiderealDeg = gmstDeg;
/** Local mean sidereal time, deg, for an east-positive longitude: GMST + λ. */
export const localSiderealDeg = (date: Date, lonEast: number) => wrap360(gmstDeg(date) + lonEast);

/**
 * The Sun's apparent tropical longitude, deg (Meeus ch. 25, low precision,
 * good to ~0.01°). Used only to place the Sun on the ecliptic; the lagna
 * never reads it.
 */
export function sunLongitude(date: Date): number {
  const T = (julianDay(date) - 2451545) / 36525;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * RAD;
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
    0.000289 * Math.sin(3 * M);
  const omega = (125.04 - 1934.136 * T) * RAD;
  return wrap360(L0 + C - 0.00569 - 0.00478 * Math.sin(omega));
}

/** Lahiri ayanamsha of date, deg. */
export const ayanamshaAt = (date: Date) => ayanamshaFor("lahiri", julianDay(date));

/* ── Directions on the sphere ──────────────────────────────────────── */

/** Unit vector of (RA, Dec), both deg. */
export function equatorialVec(raDeg: number, decDeg: number): Vec3 {
  const a = raDeg * RAD;
  const d = decDeg * RAD;
  return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
}

/** (RA, Dec) in deg of a unit (or any non-zero) vector. */
export function vecToEquatorial([x, y, z]: Vec3): { ra: number; dec: number } {
  const r = Math.hypot(x, y, z);
  return { ra: wrap360(Math.atan2(y, x) / RAD), dec: Math.asin(Math.max(-1, Math.min(1, z / r))) / RAD };
}

/** Unit vector of ecliptic (λ, β), deg, in the equatorial frame (turned by ε about +x). */
export function eclipticVec(lonDeg: number, latDeg: number, epsDeg: number): Vec3 {
  const l = lonDeg * RAD;
  const b = latDeg * RAD;
  const e = epsDeg * RAD;
  const x = Math.cos(b) * Math.cos(l);
  const y = Math.cos(b) * Math.sin(l);
  const z = Math.sin(b);
  return [x, y * Math.cos(e) - z * Math.sin(e), y * Math.sin(e) + z * Math.cos(e)];
}

/** Ecliptic (λ, β) in deg of an equatorial-frame vector. */
export function vecToEcliptic([x, y, z]: Vec3, epsDeg: number): { lon: number; lat: number } {
  const e = epsDeg * RAD;
  const ye = y * Math.cos(e) + z * Math.sin(e);
  const ze = -y * Math.sin(e) + z * Math.cos(e);
  const r = Math.hypot(x, ye, ze);
  return { lon: wrap360(Math.atan2(ye, x) / RAD), lat: Math.asin(Math.max(-1, Math.min(1, ze / r))) / RAD };
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: Vec3): Vec3 => {
  const r = Math.hypot(...a) || 1;
  return [a[0] / r, a[1] / r, a[2] / r];
};

/**
 * The observer's local frame on the sphere at sidereal time `lstDeg`:
 * zenith, and the north and east points of the horizon. At a pole the
 * meridian (and so north/east) is undefined; the frame then falls back to
 * the meridian of RA = LST so drawing still works, and `polar` says so.
 */
export function horizonFrame(latDeg: number, lstDeg: number) {
  const zenith = equatorialVec(lstDeg, latDeg);
  const polar = Math.abs(latDeg) > 89.99;
  // East is pole × zenith (RA = LST + 6h on the equator); north completes the frame.
  const east: Vec3 = polar ? equatorialVec(lstDeg + 90, 0) : norm(cross([0, 0, 1], zenith));
  const north = cross(zenith, east);
  return { zenith, nadir: [-zenith[0], -zenith[1], -zenith[2]] as Vec3, north, east, polar };
}

/** Altitude and azimuth (from north through east), deg, of an equatorial-frame vector. */
export function vecToAltAz(v: Vec3, latDeg: number, lstDeg: number) {
  const { zenith, north, east } = horizonFrame(latDeg, lstDeg);
  const n = norm(v);
  return { alt: Math.asin(Math.max(-1, Math.min(1, dot(n, zenith)))) / RAD, az: wrap360(Math.atan2(dot(n, east), dot(n, north)) / RAD) };
}

/* ── The ascendant (lagna) ─────────────────────────────────────────── */

/**
 * Tropical ecliptic longitude of the **ascendant**: the point where the
 * ecliptic meets the *eastern* half of the horizon, deg. `null` at a pole
 * (there is no east) or when the ecliptic lies in the horizon itself (it
 * happens for an instant at |lat| = 90° − ε).
 *
 * The ecliptic and the horizon are two great circles; they meet along
 * n_ecl × zenith, at two opposite points. The one with azimuth in (0°, 180°)
 * is the rising one. This is the classical formula
 * λ = atan2(cos RAMC, −(sin RAMC cos ε + tan φ sin ε)) solved as geometry, so
 * it stays right inside the polar circles, where that formula hands back the
 * descendant half the day.
 */
export function ascendantLongitude(lstDeg: number, latDeg: number, epsDeg: number): number | null {
  const { zenith, east, polar } = horizonFrame(latDeg, lstDeg);
  if (polar) return null;
  const eclPole = eclipticVec(0, 90, epsDeg);
  const line = cross(eclPole, zenith);
  if (Math.hypot(...line) < 1e-9) return null;
  const p = norm(line);
  const rising: Vec3 = dot(p, east) >= 0 ? p : [-p[0], -p[1], -p[2]];
  return vecToEcliptic(rising, epsDeg).lon;
}

/** Midheaven (MC): the ecliptic point on the upper meridian, deg. */
export function midheavenLongitude(lstDeg: number, epsDeg: number): number {
  const r = lstDeg * RAD;
  return wrap360(Math.atan2(Math.sin(r), Math.cos(r) * Math.cos(epsDeg * RAD)) / RAD);
}

/**
 * How long each tropical sign (0 = Aries/Mesha span 0–30°) takes to rise at a
 * latitude, in sidereal hours — measured by turning the sky once in small steps
 * and timing the ascendant in each sign, so it holds at every latitude,
 * including polar ones where some signs never rise and others rise backward
 * (a sign that never rises gets 0). Sums to 24 sidereal hours where every sign rises.
 * `zeroDeg` is where sign 0 starts: 0 for the tropical signs, the ayanamsha for the sidereal ones.
 */
export function signRisingHours(latDeg: number, epsDeg: number, zeroDeg = 0, steps = 7200): number[] {
  const out = new Array<number>(12).fill(0);
  const dh = 24 / steps;
  for (let i = 0; i < steps; i++) {
    const asc = ascendantLongitude(((i + 0.5) * 360) / steps, latDeg, epsDeg);
    if (asc !== null) out[Math.floor(wrap360(asc - zeroDeg) / 30) % 12]! += dh;
  }
  return out;
}

/* ── One instant, everything the page reads ────────────────────────── */

export interface SkyInstant {
  jd: number;
  eps: number;
  gmst: number;
  lst: number;
  /** RA on the local meridian = LST, deg. */
  meridianRa: number;
  sunLon: number;
  ayanamsha: number;
  /** Tropical (sayana) ascendant, deg, or null at a pole. */
  ascTropical: number | null;
  /** Sidereal (nirayana, Lahiri) ascendant, deg. */
  ascSidereal: number | null;
  mc: number;
}

export function skyAt(date: Date, latDeg: number, lonEast: number): SkyInstant {
  const eps = obliquityAt(date);
  const gmst = gmstDeg(date);
  const lst = wrap360(gmst + lonEast);
  const ascTropical = ascendantLongitude(lst, latDeg, eps);
  const ayanamsha = ayanamshaAt(date);
  return {
    jd: julianDay(date),
    eps,
    gmst,
    lst,
    meridianRa: lst,
    sunLon: sunLongitude(date),
    ayanamsha,
    ascTropical,
    ascSidereal: ascTropical === null ? null : wrap360(ascTropical - ayanamsha),
    mc: midheavenLongitude(lst, eps),
  };
}

/* ── Formatting ────────────────────────────────────────────────────── */

const sexa = (v: number, places = 0) => {
  const scale = 10 ** places;
  let total = Math.round(Math.abs(v) * 3600 * scale);
  const s = (total % (60 * scale)) / scale;
  total = Math.floor(total / (60 * scale));
  return { a: Math.floor(total / 60), m: total % 60, s };
};
const pad = (n: number) => String(n).padStart(2, "0");

/** 0–360° → "12h 34m 56s" (1h = 15°). */
export function formatHms(deg: number): string {
  const { a, m, s } = sexa(wrap360(deg) / 15);
  return `${pad(a % 24)}h ${pad(m)}m ${pad(s)}s`;
}

/** Signed degrees → "+12° 34′ 56″". */
export function formatDms(deg: number, signed = true): string {
  const { a, m, s } = sexa(deg);
  const sign = signed ? (deg < 0 ? "−" : "+") : "";
  return `${sign}${a}° ${pad(m)}′ ${pad(s)}″`;
}

/** Ecliptic longitude → sign index (0 = Aries/Mesha) and the degree inside it. */
export function signOf(lonDeg: number): { sign: number; deg: number } {
  const l = wrap360(lonDeg);
  return { sign: Math.floor(l / 30) % 12, deg: l - Math.floor(l / 30) * 30 };
}

/** Signed difference a − b on the circle, deg in (−180, 180]. */
export const angleDiff = (a: number, b: number) => wrap180(a - b);

/** The next instant after `from` when the Sun's tropical longitude reaches `targetDeg` (an equinox at 0/180, a solstice at 90/270). */
export function nextSunLongitude(from: Date, targetDeg: number): Date {
  const ahead = (ms: number) => wrap360(targetDeg - sunLongitude(new Date(ms)));
  const DAY = 86400000;
  // The Sun gains about 1° a day: step whole days until the gap wraps past zero, then bisect.
  let lo = from.getTime();
  let gap = ahead(lo);
  let hi = lo + DAY;
  while (ahead(hi) < gap && ahead(hi) > 0) {
    gap = ahead(hi);
    lo = hi;
    hi += DAY;
  }
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (ahead(mid) < 180 && ahead(mid) > 0) lo = mid;
    else hi = mid;
  }
  return new Date(hi);
}
