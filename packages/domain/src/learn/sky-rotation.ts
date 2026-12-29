/**
 * The /learn/sky-rotation page's astronomy: the sky's daily turn, star
 * classes by latitude, meridian transits, and the Sun, Moon and planets on the
 * ecliptic. Pure functions on top of {@link ./celestial-sphere} (the same
 * frames and time scale), tested in test/sky-rotation.test.ts.
 *
 * Planets come from the app's geocentric Keplerian model (J2000 elements, the
 * Earth subtracted, so retrograde loops fall out of the geometry; Meeus's
 * abridged lunar theory for the Moon). Those elements are referred to the
 * J2000 equinox; general precession in longitude is added so every longitude
 * here is of date, like the rest of the page. Good to a few tenths of a
 * degree over 1900–2100 — a display model, checked against the Swiss
 * Ephemeris in the tests.
 */

import { PLANET_ELEMENTS, ayanamsa, daysSinceJ2000, geocentricPointAt, meanLunarNode } from "../astronomy/sky3d/orbital-model";
import { eclipticVec, equatorialToAltAz, localSiderealDeg, vecToEcliptic, vecToEquatorial, wrap360 } from "./celestial-sphere";

/** Degrees the stars turn per mean solar hour: 360.9856…° per mean solar day / 24. */
export const SIDEREAL_RATE_DEG_PER_HOUR = 360.98564736629 / 24;
/** The rounded classroom rate: 360° / 24 h. */
export const SOLAR_RATE_DEG_PER_HOUR = 15;
/** How much earlier a star crosses the meridian each mean solar day, seconds (86400 − 86164.09). */
export const DAILY_STAR_GAIN_SECONDS = 86400 - 86400 / (360.98564736629 / 360);

/** Westward turn of the sky (hour-angle change) between two instants, deg, not wrapped. */
export function skyTurnDeg(fromMs: number, toMs: number): number {
  return ((toMs - fromMs) / 3600000) * SIDEREAL_RATE_DEG_PER_HOUR;
}

export type StarClass = "circumpolar" | "risesSets" | "neverRises";

/** Whether a star of declination `dec` never sets, rises and sets, or never rises at latitude `lat` (geometric horizon). */
export function starClass(dec: number, lat: number): StarClass {
  if (lat >= 0 ? dec > 90 - lat : dec < -90 - lat) return "circumpolar";
  if (lat >= 0 ? dec < lat - 90 : dec > 90 + lat) return "neverRises";
  return "risesSets";
}

/** Highest and lowest altitude of a star over a day, deg (upper and lower culmination). */
export function culminations(dec: number, lat: number): { max: number; min: number } {
  return { max: 90 - Math.abs(lat - dec), min: Math.abs(lat + dec) - 90 };
}

/** Hours (sidereal) a star spends above the horizon per turn: 24 for circumpolar, 0 if it never rises. */
export function hoursAbove(dec: number, lat: number): number {
  const c = -Math.tan((lat * Math.PI) / 180) * Math.tan((dec * Math.PI) / 180);
  if (c <= -1) return 24;
  if (c >= 1) return 0;
  return ((2 * Math.acos(c) * 180) / Math.PI) / 15;
}

/** The next instant after `from` when a star of right ascension `ra` crosses the upper meridian at `lonEast`. */
export function nextTransit(from: Date, ra: number, lonEast: number): Date {
  const ahead = wrap360(ra - localSiderealDeg(from, lonEast));
  return new Date(from.getTime() + (ahead / SIDEREAL_RATE_DEG_PER_HOUR) * 3600000);
}

/** Altitude/azimuth of (RA, Dec) for a place and instant. */
export function altAzAt(date: Date, ra: number, dec: number, lat: number, lonEast: number) {
  return equatorialToAltAz({ ra, dec }, localSiderealDeg(date, lonEast), lat);
}

/* ── Sun, Moon and planets ─────────────────────────────────────────── */

export const SKY_BODIES = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn"] as const;
export type SkyBody = (typeof SKY_BODIES)[number];

/** General precession in longitude since J2000, deg (Lieske 1977, the same polynomial as the app's ayanamsha drift). */
const precessionSinceJ2000 = (dt: number) => {
  const T = dt / 36525;
  return 1.3969713 * T + 0.0003086 * T * T;
};

export interface BodyPlace {
  /** Tropical ecliptic longitude of date, deg. */
  lon: number;
  /** Ecliptic latitude, deg. */
  lat: number;
  distanceAu: number;
}

/** Geocentric ecliptic place of a body at an instant. */
export function bodyAt(key: SkyBody, date: Date): BodyPlace {
  return bodyAtDt(key, daysSinceJ2000(date));
}

function bodyAtDt(key: SkyBody, dt: number): BodyPlace {
  const p = geocentricPointAt(key, dt);
  // The model returns Lahiri sidereal; undo that to the J2000-frame longitude, then precess to date.
  // The Moon's series is already referred to the equinox of date.
  const j2000 = p.longitude + ayanamsa(dt);
  return { lon: wrap360(j2000 + (key === "moon" ? 0 : precessionSinceJ2000(dt))), lat: p.latitude, distanceAu: p.distanceAu };
}

/** Apparent motion along the ecliptic, deg per day (negative = retrograde). */
export function bodySpeed(key: SkyBody, date: Date): number {
  const dt = daysSinceJ2000(date);
  const a = bodyAtDt(key, dt - 0.5).lon;
  const b = bodyAtDt(key, dt + 0.5).lon;
  return ((b - a + 540) % 360) - 180;
}

export interface TrailPoint extends BodyPlace {
  ms: number;
  retrograde: boolean;
}

/** A body's path against the stars, `days` either side of `center`, in `n` steps. */
export function bodyTrail(key: SkyBody, center: Date, days: number, n = 240): TrailPoint[] {
  const out: TrailPoint[] = [];
  const dt0 = daysSinceJ2000(center) - days;
  const step = (2 * days) / n;
  let prev = bodyAtDt(key, dt0 - step).lon;
  for (let i = 0; i <= n; i++) {
    const dt = dt0 + i * step;
    const p = bodyAtDt(key, dt);
    const d = ((p.lon - prev + 540) % 360) - 180;
    out.push({ ...p, ms: center.getTime() + (i * step - days) * 86400000, retrograde: key !== "sun" && key !== "moon" && d < 0 });
    prev = p.lon;
  }
  return out;
}

/** How long a trail each body needs to show its own motion, days either side. */
export const TRAIL_DAYS: Record<SkyBody, number> = { sun: 182, moon: 14, mercury: 60, venus: 150, mars: 200, jupiter: 240, saturn: 240 };

/**
 * The middle of the retrograde loop nearest `from` (where the motion is most
 * westward): for an outer planet that is opposition, for Mercury and Venus
 * inferior conjunction. Searched a day at a time within a synodic period.
 */
export function nearestRetrograde(key: Exclude<SkyBody, "sun" | "moon">, from: Date): Date {
  const span = { mercury: 120, venus: 600, mars: 800, jupiter: 400, saturn: 380 }[key];
  let best = from.getTime();
  let slowest = Infinity;
  for (let d = -span / 2; d <= span / 2; d++) {
    const t = from.getTime() + d * 86400000;
    const v = bodySpeed(key, new Date(t));
    // Most negative speed, preferring the loop closest to the start date.
    const score = v + Math.abs(d) * 1e-5;
    if (score < slowest) {
      slowest = score;
      best = t;
    }
  }
  return new Date(best);
}

/* ── Stars ─────────────────────────────────────────────────────────── */

/**
 * J2000 (RA, Dec) moved to the equator and equinox of `date`: turned about
 * the ecliptic pole by the general precession. Enough for figures on a sky
 * that spans a few centuries (the ecliptic's own slow tilt is left out).
 */
export function precessToDate(ra: number, dec: number, date: Date, epsDate: number): { ra: number; dec: number } {
  const ecl = vecToEcliptic(equatorialVec(ra, dec), 23.4392911);
  return vecToEquatorial(eclipticVec(ecl.lon + precessionSinceJ2000(daysSinceJ2000(date)), ecl.lat, epsDate));
}

function equatorialVec(ra: number, dec: number): [number, number, number] {
  const a = (ra * Math.PI) / 180;
  const d = (dec * Math.PI) / 180;
  return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
}

/* ── Orbital planes and the zodiac's two kinds of division ───────────── */

/**
 * Where a body's orbital plane meets the sky: ascending node (ecliptic
 * longitude of date) and inclination to the ecliptic. Heliocentric for the
 * planets (the plane they actually move in), geocentric for the Moon (its
 * node regresses once in 18.6 years).
 */
export function orbitPlane(key: Exclude<SkyBody, "sun">, date: Date): { node: number; incl: number } {
  const dt = daysSinceJ2000(date);
  if (key === "moon") return { node: meanLunarNode(dt), incl: MOON_INCLINATION };
  const el = PLANET_ELEMENTS[key];
  return { node: wrap360(el.node + precessionSinceJ2000(dt)), incl: el.i };
}

/** Mean inclination of the Moon's orbit to the ecliptic, deg. */
export const MOON_INCLINATION = 5.145;

/** Half-width of the traditional zodiac belt, deg either side of the ecliptic. */
export const ZODIAC_BELT_HALF_WIDTH = 8;

/**
 * Where the ecliptic crosses from one IAU constellation into the next —
 * ecliptic longitude at J2000, deg, approximate (the boundaries are B1875
 * lines of RA and Dec; their crossings move with precession). Thirteen
 * constellations, unequal: Scorpius gets under 7°, Virgo over 43°.
 */
export const IAU_ECLIPTIC_CONSTELLATIONS: { key: string; from: number }[] = [
  { key: "Pisces", from: 351.57 },
  { key: "Aries", from: 29.09 },
  { key: "Taurus", from: 53.47 },
  { key: "Gemini", from: 90.43 },
  { key: "Cancer", from: 118.26 },
  { key: "Leo", from: 138.18 },
  { key: "Virgo", from: 174.15 },
  { key: "Libra", from: 218.02 },
  { key: "Scorpius", from: 241.13 },
  { key: "Ophiuchus", from: 247.94 },
  { key: "Sagittarius", from: 266.62 },
  { key: "Capricornus", from: 299.71 },
  { key: "Aquarius", from: 327.89 },
];

/** The same boundaries moved to the equinox of `date`. */
export function constellationSpans(date: Date): { key: string; from: number; to: number }[] {
  const shift = precessionSinceJ2000(daysSinceJ2000(date));
  const list = IAU_ECLIPTIC_CONSTELLATIONS;
  return list.map((c, i) => ({ key: c.key, from: wrap360(c.from + shift), to: wrap360(list[(i + 1) % list.length]!.from + shift) }));
}
