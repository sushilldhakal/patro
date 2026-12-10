/**
 * The numbers behind the Moon pages (/learn/lunar-month first): the Sun–Moon
 * angle, tithis and pakshas, new and full moons, synodic and sidereal months,
 * and the nakshatra that names each lunar month.
 *
 * One source for both bodies: our own analytic Drik series
 * (../astronomy/drik-analytic — Moon to about an arcminute, so a tithi edge
 * to a few minutes). Longitudes from it are sidereal (Lahiri); the Sun–Moon
 * angle does not depend on the ayanamsha. Every edge is root-searched: a
 * bracket by stepping, then bisection.
 */
import { drikAnalyticSource, drikAyanamshaAt, drikLatitudeAt } from "../astronomy/drik-analytic";

export const DAY = 86400000;
/** Mean lengths (days), for labels and estimates only — every shown edge is solved. */
export const SYNODIC_DAYS = 29.530589;
export const SIDEREAL_MONTH_DAYS = 27.321662;
export const TITHI_DEG = 12;
export const NAKSHATRA_DEG = 360 / 27;

const wrap360 = (x: number) => ((x % 360) + 360) % 360;
const wrap180 = (x: number) => wrap360(x + 180) - 180;
export const jdOfMs = (ms: number) => ms / DAY + 2440587.5;

/** Sidereal (Lahiri) longitudes of the Sun and Moon, deg. */
export function sunMoon(ms: number): { sun: number; moon: number } {
  const p = drikAnalyticSource.positionsAt(jdOfMs(ms), 2, false);
  if (!p) throw new Error("lunar-lab: no positions");
  return { sun: p.longitude[0]!, moon: p.longitude[1]! };
}
/** The Moon's tropical longitude (sidereal + the same series' ayanamsha), deg — for drawing among the equinox-based scene. */
export const moonTropical = (ms: number) => wrap360(sunMoon(ms).moon + drikAyanamshaAt(jdOfMs(ms)));
export const moonLatitude = (ms: number) => drikLatitudeAt("moon", jdOfMs(ms));

/** How far the Moon is ahead of the Sun, 0–360° (0 new moon, 180 full moon). */
export const elongation = (ms: number) => {
  const { sun, moon } = sunMoon(ms);
  return wrap360(moon - sun);
};

/** First instant after `fromMs` when `f` (an angle that grows) crosses `target`. Step `stepDays`, then bisect to about a second. */
function nextCrossing(f: (ms: number) => number, target: number, fromMs: number, stepDays: number, maxDays: number): number {
  let a = fromMs;
  let fa = wrap180(f(a) - target);
  for (let t = fromMs + stepDays * DAY; t <= fromMs + maxDays * DAY; t += stepDays * DAY) {
    const fb = wrap180(f(t) - target);
    // A crossing: from just behind the target to at or past it (not the wrap on the far side).
    if (fa < 0 && fb >= 0 && fb - fa < 180) {
      let lo = a;
      let hi = t;
      for (let i = 0; i < 40 && hi - lo > 500; i += 1) {
        const mid = (lo + hi) / 2;
        if (wrap180(f(mid) - target) < 0) lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    }
    a = t;
    fa = fb;
  }
  throw new Error("lunar-lab: no crossing found");
}

/** The next time the Sun–Moon angle reaches `deg` (12k: a tithi edge; 0 new moon; 180 full moon). */
export const nextElongation = (deg: number, fromMs: number) => nextCrossing(elongation, wrap360(deg), fromMs, 0.5, 40);
export const nextNewMoon = (fromMs: number) => nextElongation(0, fromMs);
export const nextFullMoon = (fromMs: number) => nextElongation(180, fromMs);
/** The new moon at or before `ms`. */
export const prevNewMoon = (ms: number) => lastBefore(ms, 0);
/** The last time before `ms` the Sun–Moon angle reached `deg`. */
function lastBefore(ms: number, deg: number): number {
  let t = nextElongation(deg, ms - 32 * DAY);
  for (;;) {
    const n = nextElongation(deg, t + DAY);
    if (n > ms) return t;
    t = n;
  }
}

export type Paksha = "shukla" | "krishna";
export interface TithiNow {
  /** 0–29 through the month: 0 Shukla Pratipada … 14 Purnima, 15 Krishna Pratipada … 29 Amavasya. */
  index: number;
  paksha: Paksha;
  /** 1–15 within the paksha (15 = Purnima or Amavasya). */
  day: number;
  startMs: number;
  endMs: number;
  elongation: number;
}

/** The tithi running at `ms`, with its solved start and end. */
export function tithiAt(ms: number): TithiNow {
  const e = elongation(ms);
  const index = Math.floor(e / TITHI_DEG) % 30;
  return {
    index,
    paksha: index < 15 ? "shukla" : "krishna",
    day: (index % 15) + 1,
    startMs: lastBefore(ms + 1, index * TITHI_DEG),
    endMs: nextElongation((index + 1) * TITHI_DEG, ms),
    elongation: e,
  };
}

/** The thirty tithis of the lunar month that starts at the new moon `newMoonMs` (start, end, length). */
export function tithisOfMonth(newMoonMs: number): { index: number; startMs: number; endMs: number }[] {
  const out: { index: number; startMs: number; endMs: number }[] = [];
  let start = newMoonMs;
  for (let i = 0; i < 30; i += 1) {
    const end = i === 29 ? nextNewMoon(start + DAY / 2) : nextElongation((i + 1) * TITHI_DEG, start + 60000);
    out.push({ index: i, startMs: start, endMs: end });
    start = end;
  }
  return out;
}

/** `n` lunations from the new moon at or after `fromMs`: start, full moon, end (the next new moon). */
export function lunations(fromMs: number, n: number): { newMs: number; fullMs: number; endMs: number }[] {
  const out: { newMs: number; fullMs: number; endMs: number }[] = [];
  let nm = nextNewMoon(fromMs);
  for (let i = 0; i < n; i += 1) {
    const full = nextFullMoon(nm + DAY);
    const end = nextNewMoon(full + DAY);
    out.push({ newMs: nm, fullMs: full, endMs: end });
    nm = end;
  }
  return out;
}

/** When the Moon next returns to the same place among the stars as at `ms` (one sidereal month). */
export function siderealReturn(ms: number): number {
  const lon0 = sunMoon(ms).moon;
  return nextCrossing((t) => sunMoon(t).moon, lon0, ms + 20 * DAY, 0.25, 15);
}
/** When the Moon next has the same angle from the Sun as at `ms` (one synodic month). */
export const synodicReturn = (ms: number) => nextElongation(elongation(ms), ms + 20 * DAY);

/** How far the Sun moved among the stars between two instants, deg — the extra the Moon must chase. */
export const sunTravel = (fromMs: number, toMs: number) => wrap360(sunMoon(toMs).sun - sunMoon(fromMs).sun);

export const nakshatraOf = (siderealLon: number) => Math.floor(wrap360(siderealLon) / NAKSHATRA_DEG);

/**
 * The lunar month a full-moon nakshatra names (0 = Vaishakha … 11 = Chaitra). The twelve naming
 * nakshatras take their neighbours: Vishakha–Anuradha → Vaishakha, Jyeshtha–Mula → Jyeshtha,
 * the Ashadhas → Ashadha, Shravana–Dhanishtha → Shravana, Shatabhisha and the Bhadrapadas → Bhadra,
 * Revati, Ashwini and Bharani → Ashwin, Krittika–Rohini → Kartik, Mrigashira–Ardra → Margashirsha,
 * Punarvasu–Pushya → Pausha, Ashlesha–Magha → Magha, the Phalgunis and Hasta → Phalguna,
 * Chitra–Swati → Chaitra.
 */
const MONTH_OF_NAKSHATRA = [5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 10, 11, 11, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 5];
export const monthNamedBy = (nakshatra: number) => MONTH_OF_NAKSHATRA[nakshatra]!;

export interface NamedMonth {
  newMs: number;
  fullMs: number;
  endMs: number;
  /** The month's name by the rule the patro follows: the Sun's rashi at the opening new moon (Meena → Chaitra, Mesha → Vaishakha …). */
  month: number;
  /** No sankranti inside it: the Sun stays in one rashi, so the month repeats the next one's name as adhik. */
  adhik: boolean;
  /** The Moon's nakshatra at the full moon, and the month that nakshatra would name by the old rule of thumb. */
  nakshatra: number;
  nakshatraMonth: number;
}

/**
 * `n` lunar months (amanta, new moon to new moon) from the new moon at or after `fromMs`, each with
 * both names: the patro's solar rule and the full-moon nakshatra. They mostly agree; the nakshatra
 * rule drifts a step when the full moon falls early or late in its month.
 */
export function namedMonths(fromMs: number, n: number): NamedMonth[] {
  const rashi = (ms: number) => Math.floor(sunMoon(ms).sun / 30);
  return lunations(fromMs, n).map((l) => {
    const nk = nakshatraOf(sunMoon(l.fullMs).moon);
    const r = rashi(l.newMs);
    return { ...l, month: r, adhik: rashi(l.endMs) === r, nakshatra: nk, nakshatraMonth: monthNamedBy(nk) };
  });
}

/** The next instants of the tithis fasts and festivals hang on: Shukla and Krishna Ekadashi, Purnima, Amavasya, Chaturthi. */
export const KEY_TITHIS = [
  { index: 3, key: "chaturthi" },
  { index: 10, key: "ekadashiShukla" },
  { index: 14, key: "purnima" },
  { index: 25, key: "ekadashiKrishna" },
  { index: 29, key: "amavasya" },
] as const;
export function nextKeyTithis(fromMs: number): { key: (typeof KEY_TITHIS)[number]["key"]; index: number; startMs: number; endMs: number }[] {
  return KEY_TITHIS.map(({ index, key }) => {
    const startMs = nextElongation(index * TITHI_DEG, fromMs);
    return { key, index, startMs, endMs: nextElongation((index + 1) * TITHI_DEG, startMs + 60000) };
  }).sort((a, b) => a.startMs - b.startMs);
}

export const YOGA_DEG = 360 / 27;
/** The Moon's sidereal longitude (for the nakshatra edges, which are fixed among the stars). */
const moonSid = (ms: number) => sunMoon(ms).moon;
const sunPlusMoon = (ms: number) => {
  const { sun, moon } = sunMoon(ms);
  return wrap360(sun + moon);
};

/** First time the angle `f` (growing) was at `deg`, before `ms` (looking back up to `maxDays`). */
function lastCrossing(f: (ms: number) => number, deg: number, ms: number, maxDays: number): number {
  let t = nextCrossing(f, deg, ms - maxDays * DAY, 0.25, maxDays + 1);
  for (;;) {
    let n: number;
    try {
      n = nextCrossing(f, deg, t + 3600000, 0.25, maxDays);
    } catch {
      return t;
    }
    if (n > ms) return t;
    t = n;
  }
}

export interface LimbNow {
  index: number;
  startMs: number;
  endMs: number;
}
/** The five limbs at `ms`, each with its solved start and end: tithi, nakshatra (and pada), yoga, karana (0–59 through the month). */
export function panchangaAt(ms: number): { tithi: TithiNow; nakshatra: LimbNow & { pada: number }; yoga: LimbNow; karana: LimbNow } {
  const tithi = tithiAt(ms);
  const m = moonSid(ms);
  const nk = Math.floor(m / NAKSHATRA_DEG);
  const y = Math.floor(sunPlusMoon(ms) / YOGA_DEG);
  const half = Math.floor(tithi.elongation / 6);
  const kStart = half % 2 === 0 ? tithi.startMs : nextElongation(half * 6, tithi.startMs + 60000);
  return {
    tithi,
    nakshatra: {
      index: nk,
      pada: Math.floor((m % NAKSHATRA_DEG) / (NAKSHATRA_DEG / 4)) + 1,
      startMs: lastCrossing(moonSid, nk * NAKSHATRA_DEG, ms + 1, 2),
      endMs: nextCrossing(moonSid, (nk + 1) * NAKSHATRA_DEG, ms, 0.25, 3),
    },
    yoga: { index: y, startMs: lastCrossing(sunPlusMoon, y * YOGA_DEG, ms + 1, 2), endMs: nextCrossing(sunPlusMoon, (y + 1) * YOGA_DEG, ms, 0.25, 3) },
    karana: { index: half, startMs: kStart, endMs: nextElongation((half + 1) * 6, ms) },
  };
}

/** The karana name index (0–10 into KARANA_NAMES) for half-tithi `k` (0–59): Kimstughna first, seven movable ×8, then Shakuni, Chatushpada, Naga. */
export const karanaNameIndex = (k: number) => (k === 0 ? 10 : k >= 57 ? k - 50 : (k - 1) % 7);
