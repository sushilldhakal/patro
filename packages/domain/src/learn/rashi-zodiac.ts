/**
 * The twelve rashis as a coordinate frame, for /learn/rashi: twelve equal 30°
 * slices of ecliptic longitude, their traditional classifications (quality,
 * element, ruling graha, odd/even), tropical ↔ sidereal conversion through an
 * ayanamsha, and the Sun's ingresses (sankranti) into each slice. Pure and
 * deterministic; the page draws what these return and computes nothing itself.
 */
import { ayanamshaFor, type DrikAyanamsha } from "../astronomy/ayanamsha-modes";
import { julianDayOf, sunLongitude, wrap360 } from "./celestial-sphere";

export type { DrikAyanamsha };

/** Every rashi spans exactly this many degrees: 12 × 30° = 360°. */
export const RASHI_SPAN = 30;

export type Quality = "chara" | "sthira" | "dvisvabhava";
export type Element = "agni" | "prithvi" | "vayu" | "jala";
export type Lord = "sun" | "moon" | "mars" | "mercury" | "jupiter" | "venus" | "saturn";
export type Reference = "tropical" | "sidereal";

export const QUALITIES: readonly Quality[] = ["chara", "sthira", "dvisvabhava"];
export const ELEMENTS: readonly Element[] = ["agni", "prithvi", "vayu", "jala"];
/** The seven classical grahas, in weekday order. No Uranus, Neptune or Pluto. */
export const LORDS: readonly Lord[] = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn"];

export interface Rashi {
  index: number;
  /** Nepali name. */
  ne: string;
  /** Sanskrit name (nominative) and its IAST. */
  sa: string;
  iast: string;
  /** Western sign name. */
  en: string;
  /** Text glyph (U+FE0E asks for the text form, not the emoji). */
  glyph: string;
  /** What the sign is pictured as. */
  symbol: { ne: string; en: string };
  lord: Lord;
  element: Element;
  quality: Quality;
  /** 1st, 3rd, 5th … are odd (विषम); 2nd, 4th … even (सम). */
  odd: boolean;
}

const NAMES: [ne: string, sa: string, iast: string, en: string, symNe: string, symEn: string][] = [
  ["मेष", "मेषः", "Meṣa", "Aries", "भेडा", "Ram"],
  ["वृषभ", "वृषभः", "Vṛṣabha", "Taurus", "साँढे", "Bull"],
  ["मिथुन", "मिथुनम्", "Mithuna", "Gemini", "युगल (जोडी)", "Couple"],
  ["कर्कट", "कर्कटः", "Karkaṭa", "Cancer", "गँगटो", "Crab"],
  ["सिंह", "सिंहः", "Siṃha", "Leo", "सिंह", "Lion"],
  ["कन्या", "कन्या", "Kanyā", "Virgo", "कन्या (युवती)", "Maiden"],
  ["तुला", "तुला", "Tulā", "Libra", "तराजु", "Scales"],
  ["वृश्चिक", "वृश्चिकः", "Vṛścika", "Scorpio", "बिच्छी", "Scorpion"],
  ["धनु", "धनुः", "Dhanuḥ", "Sagittarius", "धनुष (धनुर्धारी)", "Bow (archer)"],
  ["मकर", "मकरः", "Makara", "Capricorn", "मकर (जलजन्तु)", "Makara (sea creature)"],
  ["कुम्भ", "कुम्भः", "Kumbha", "Aquarius", "घडा", "Water pot"],
  ["मीन", "मीनः", "Mīna", "Pisces", "दुई माछा", "Two fish"],
];

/** Classical Vedic rulership (Brihat Parashara Hora Shastra). */
const LORD_OF: readonly Lord[] = ["mars", "venus", "mercury", "moon", "sun", "mercury", "venus", "mars", "jupiter", "saturn", "saturn", "jupiter"];
const GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

export const RASHIS: readonly Rashi[] = NAMES.map(([ne, sa, iast, en, symNe, symEn], i) => ({
  index: i,
  ne,
  sa,
  iast,
  en,
  glyph: `${GLYPHS[i]}︎`,
  symbol: { ne: symNe, en: symEn },
  lord: LORD_OF[i]!,
  // The traditional cycles: elements repeat every 4 signs, qualities every 3.
  element: ELEMENTS[i % 4]!,
  quality: QUALITIES[i % 3]!,
  odd: i % 2 === 0,
}));

/* ── The frame ─────────────────────────────────────────────────────── */

/** The rashi (0 = Mesha … 11 = Meena) a longitude falls in. A boundary belongs to the sign it opens: 30° is Vrishabha, 360° is Mesha. */
export function rashiIndex(lonDeg: number): number {
  // wrap360 can return 360 - ε for tiny negatives; the min keeps the index in 0..11.
  return Math.min(11, Math.floor(wrap360(lonDeg) / RASHI_SPAN));
}

/** Degrees already travelled inside the rashi, 0 ≤ d < 30. */
export const degreeInRashi = (lonDeg: number) => wrap360(lonDeg) - rashiIndex(lonDeg) * RASHI_SPAN;

/** The longitude span of a rashi, deg: [from, to). */
export const rashiRange = (index: number) => ({ from: index * RASHI_SPAN, to: (index + 1) * RASHI_SPAN });

/** Every boundary, 0°, 30° … 330°. */
export const RASHI_BOUNDARIES: readonly number[] = RASHIS.map((r) => r.index * RASHI_SPAN);

/* ── Tropical ↔ sidereal ───────────────────────────────────────────── */

/** The ayanamsha conventions the page offers, Lahiri (Nepal's official reckoning) first. */
export const AYANAMSHA_MODES: readonly DrikAyanamsha[] = ["lahiri", "true_citra", "raman", "kp", "true_pushya"];

/** The ayanamsha of a convention at an instant, deg: how far sidereal 0° lies east of the equinox. */
export const ayanamshaOf = (mode: DrikAyanamsha, date: Date) => ayanamshaFor(mode, julianDayOf(date));

/** Sidereal (nirayana) longitude = tropical (sayana) − ayanamsha, in 0–360°. */
export const toSidereal = (tropicalDeg: number, ayanamshaDeg: number) => wrap360(tropicalDeg - ayanamshaDeg);

/** Tropical (sayana) longitude = sidereal (nirayana) + ayanamsha, in 0–360°. */
export const toTropical = (siderealDeg: number, ayanamshaDeg: number) => wrap360(siderealDeg + ayanamshaDeg);

/** The longitude a reference frame reads for a tropical longitude. */
export const lonIn = (ref: Reference, tropicalDeg: number, ayanamshaDeg: number) => (ref === "tropical" ? wrap360(tropicalDeg) : toSidereal(tropicalDeg, ayanamshaDeg));

/** Where a frame's 0° sits, as a tropical longitude (the equinox, or the equinox plus the ayanamsha). */
export const zeroOf = (ref: Reference, ayanamshaDeg: number) => (ref === "tropical" ? 0 : wrap360(ayanamshaDeg));

/** The Sun's longitude in a frame. */
export const sunLonIn = (date: Date, ref: Reference, mode: DrikAyanamsha = "lahiri") => lonIn(ref, sunLongitude(date), ayanamshaOf(mode, date));

/* ── Ingresses (sankranti) ─────────────────────────────────────────── */

const DAY = 86400000;

/**
 * The first instant at or after `fromMs` when the Sun's longitude in a frame
 * reaches `target`: whole-day steps (the Sun moves about 1° a day) until it
 * passes, then bisection to under a second.
 */
export function nextIngress(target: number, fromMs: number, ref: Reference, mode: DrikAyanamsha = "lahiri"): number {
  const ahead = (ms: number) => wrap360(target - sunLonIn(new Date(ms), ref, mode));
  let lo = fromMs;
  let gap = ahead(lo);
  if (gap === 0) return lo;
  let hi = lo + DAY;
  // Still before the target while the gap keeps shrinking; once it jumps up to ~359° the target was crossed.
  while (ahead(hi) < gap && ahead(hi) > 0) {
    lo = hi;
    gap = ahead(lo);
    hi += DAY;
  }
  while (hi - lo > 500) {
    const mid = (lo + hi) / 2;
    const g = ahead(mid);
    if (g > 0 && g < 180) lo = mid;
    else hi = mid;
  }
  return Math.round(hi);
}

export interface Ingress {
  rashi: number;
  ms: number;
}

/** The Sun's twelve ingresses after `fromMs`, in time order: the next one, then the eleven after it. */
export function ingressesFrom(fromMs: number, ref: Reference, mode: DrikAyanamsha = "lahiri"): Ingress[] {
  const out: Ingress[] = [];
  let t = fromMs;
  let next = (rashiIndex(sunLonIn(new Date(t), ref, mode)) + 1) % 12;
  for (let k = 0; k < 12; k++) {
    t = nextIngress(next * RASHI_SPAN, t, ref, mode);
    out.push({ rashi: next, ms: t });
    t += DAY; // past this boundary, so the next search starts clear of it
    next = (next + 1) % 12;
  }
  return out;
}

/** Ingresses of one calendar year (UTC), Mesha first: the sankrantis of the solar year that starts in it. */
export function yearIngresses(year: number, ref: Reference, mode: DrikAyanamsha = "lahiri"): Ingress[] {
  // The Mesha ingress falls in March (tropical) or April (sidereal); start a month before.
  const start = Date.UTC(year, 1, 15);
  const first = nextIngress(0, start, ref, mode);
  return ingressesFrom(first - DAY, ref, mode);
}

/* ── Groups ────────────────────────────────────────────────────────── */

export const rashisOfQuality = (q: Quality) => RASHIS.filter((r) => r.quality === q).map((r) => r.index);
export const rashisOfElement = (e: Element) => RASHIS.filter((r) => r.element === e).map((r) => r.index);
export const rashisOfLord = (l: Lord) => RASHIS.filter((r) => r.lord === l).map((r) => r.index);

/** Search by Nepali, Sanskrit/IAST or English name (case- and diacritic-insensitive). */
export function matchesRashi(r: Rashi, query: string): boolean {
  const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const q = fold(query.trim());
  if (!q) return true;
  return [r.ne, r.sa, r.iast, r.en].some((n) => fold(n).includes(q));
}
