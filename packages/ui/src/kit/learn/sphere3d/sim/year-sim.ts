import { sample } from "./sphere-kit";
/**
 * The solar-year page's state beyond the shared sphere sim, and the geometry
 * of its Sun-centred scene. The scene is drawn in the **star-fixed frame**
 * (the ecliptic of J2000, which the stars keep): ecliptic north is world +y
 * and star-frame longitude λ sits at world (cos λ, 0, −sin λ). The Earth moves
 * through it at its true (sidereal) rate; the equinox slides west through it
 * by the real precession — or, in the lesson that magnifies the slip, by a
 * stated multiple of it. Every number comes from @vedic-patro/domain/learn/solar-year.
 */
import { illustration } from "@vedic-patro/design-tokens";
import type { YearStage } from "@vedic-patro/domain/learn/solar-year-copy";
import {
  accumulate,
  ayanamshaOf,
  centuriesOf,
  earthTropicalLongitude,
  precessionDeg,
  starFrameLongitude,
  suryaSunLongitude,
  type DrikAyanamsha,
} from "@vedic-patro/domain/learn/solar-year";
import { sunLongitude, wrap360 } from "@vedic-patro/domain/learn/celestial-sphere";
import { sunDistanceAU } from "@vedic-patro/domain/learn/seasons";
import type { SphereBook } from "./sphere-sim";

const DEG = Math.PI / 180;
export const DAY = 86400000;
export const J2000_MS = Date.UTC(2000, 0, 1, 12);
const YEAR_MS = 365.2425 * DAY;

/** Scene units per AU (the Earth's radius is 1: body sizes are not to scale; the orbit's shape is). */
export const AU = 8;
export const SUN_RADIUS = 1.6;
/** Radii of the tropical and sidereal sign rings and the IAU constellation ring. */
export const RING_TROP = 10.4;
export const RING_SID = 11.5;
export const RING_CONS = 12.6;

export const YEAR_COLORS = {
  sayana: illustration.sky68,
  nirayana: illustration.amber70,
  surya: illustration.pink70,
  equator: illustration.sky68,
  ecliptic: illustration.amber70,
  axis: illustration.sky91,
  earthPath: illustration.teal55,
  cons: illustration.sky67,
  sun: illustration.amber92,
};

export type ZodiacView = "tropical" | "sidereal" | "constellations";

export type YearState = {
  /** Where the double dial (and lesson 4's lap arcs) count from, UTC ms. */
  lapStartMs: number;
  /** Multiple of the real precession the picture draws (1 = real). */
  exaggeration: number;
  /** Instant the magnified slip is measured from. */
  exAnchorMs: number;
  /** The precession clock (lessons 5 and 7), UTC ms; null follows the year clock. */
  epochMs: number | null;
  epochPlaying: boolean;
  /** Years per real second. */
  epochSpeed: number;
  zodiacView: ZodiacView;
  ayanMode: DrikAyanamsha;
  /** Lesson 9: the span picked, and the span drawn (eased toward it). */
  accumYears: number;
  accumShown: number;
  /** A glide of the year clock: from/to UTC ms, t in 0..1. */
  seek: { from: number; to: number; t: number } | null;
  /** The camera rides beside the Earth. */
  follow: boolean;
};

export const newYearState = (now: number): YearState => ({
  lapStartMs: now,
  exaggeration: 1,
  exAnchorMs: now,
  epochMs: null,
  epochPlaying: false,
  epochSpeed: 500,
  zodiacView: "sidereal",
  ayanMode: "lahiri",
  accumYears: 100,
  accumShown: 0,
  seek: null,
  follow: false,
});

/** Calendar year (astronomical: 0 = 1 BCE) of an instant, and back. */
export const yearOfMs = (ms: number) => 2000 + (ms - J2000_MS) / YEAR_MS;
export const msOfYear = (year: number) => J2000_MS + (year - 2000) * YEAR_MS;

/** The instant the precession-dependent parts follow. */
export const refMs = (y: YearState, timeMs: number) => y.epochMs ?? timeMs;

/** World position of a star-frame longitude at radius r. */
export const worldAt = (lonDeg: number, r: number, h = 0): [number, number, number] => [r * Math.cos(lonDeg * DEG), h, -r * Math.sin(lonDeg * DEG)];

/** Points of an arc on the ecliptic plane, deg from `from` to `to` (to > from). */
export const arc = (r: number, from: number, to: number, n = 96, h = 0) => sample(n, (t) => worldAt(from + (to - from) * t, r, h));

/** The Earth's star-frame longitude and its place in the scene. */
export const earthAngle = (date: Date) => starFrameLongitude(earthTropicalLongitude(date), date);
export function earthWorld(date: Date): [number, number, number] {
  return worldAt(earthAngle(date), sunDistanceAU(date) * AU);
}

/** The ayanamshas are modelled for ±2000 years; outside that, take the edge (their zero points barely move among the stars). */
const clampMs = (ms: number) => Math.min(msOfYear(4000), Math.max(msOfYear(0), ms));

/** Star-frame angle of a convention's sidereal 0° (fixed among the stars, so nearly constant). */
export function siderealZeroAngle(mode: DrikAyanamsha, ms: number): number {
  const d = new Date(clampMs(ms));
  return wrap360(ayanamshaOf(mode, d) - precessionDeg(centuriesOf(d)));
}

/** Star-frame angle of the Surya Siddhanta's 0° (where the text's Sun reads 0°). */
export function suryaZeroAngle(ms: number): number {
  const d = new Date(clampMs(ms));
  return wrap360(sunLongitude(d) - suryaSunLongitude(d) - precessionDeg(centuriesOf(d)));
}

/** The equinox as drawn: the real slide, magnified from the anchor by `exaggeration`, and pushed on by lesson 9's span. */
export function equinoxDrawn(y: YearState, timeMs: number): number {
  const ms = refMs(y, timeMs);
  const P = precessionDeg(centuriesOf(new Date(ms)));
  const P0 = precessionDeg(centuriesOf(new Date(y.exAnchorMs)));
  const extra = y.accumShown > 0 ? accumulate(y.accumShown, Math.round(yearOfMs(ms))).angleDeg : 0;
  return wrap360(-(P0 + (P - P0) * y.exaggeration) - extra);
}

/** Simulated seconds per real second each lesson opens with. */
export const YEAR_STAGE_SPEED: Record<YearStage, number> = { 1: 864000, 2: 432000, 3: 864000, 4: 864000, 5: 86400, 6: 86400, 7: 86400, 8: 432000, 9: 864000, 10: 864000 };
/** Lessons where the camera rides beside the Earth. */
export const FOLLOW_STAGES: readonly number[] = [5];
/** Lessons with their own precession clock. */
export const EPOCH_STAGES: readonly number[] = [5, 7];

const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export const YEAR_BOOK: SphereBook = {
  stagesOf: {
    // The sphere, in the observer's view.
    horizon: ALL,
    observer: ALL,
    poles: ALL,
    celestialEquator: ALL,
    ecliptic: ALL,
    eclPoints: ALL,
    sun: ALL,
    belt: ALL,
    constellations: ALL,
    // The Sun-centred scene.
    ySun: ALL,
    yOrbit: ALL,
    yEquinox: ALL,
    yStellar: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    yRings: [2, 3, 4, 6, 7, 8, 9, 10],
    ySight: [2, 6, 7, 8],
    yLapArcs: [4],
    yLonArcs: [6],
    yAxis: [5],
    yEarthRings: [5],
    yPoleStars: [5],
    yMesha: [8],
    ySurya: [7],
  },
  // Observer (ground) view: from the south, a little above the horizon.
  poses: Object.fromEntries(ALL.map((k) => [k, [7, 5.5, 15]])) as Record<number, [number, number, number]>,
  // Sun-centred: from above and outside the rings, or (riding along) beside the Earth.
  spacePoses: { 1: [0, 19, 21], 2: [0, 22, 20], 3: [0, 21, 21], 4: [0, 22, 20], 5: [-6.5, 5, 11.5], 6: [0, 23, 18], 7: [0, 23, 18], 8: [0, 22, 20], 9: [0, 25, 16], 10: [0, 22, 20] },
};

/** Point the camera's focus and heading at what the stage looks at now. */
export function aim(s: { space: boolean; timeMs: number; focus: [number, number, number]; heading: number }, y: YearState) {
  const ride = s.space && y.follow;
  const d = new Date(s.timeMs);
  s.focus = ride ? earthWorld(d) : [0, 0, 0];
  s.heading = ride ? earthAngle(d) * DEG : 0;
}
