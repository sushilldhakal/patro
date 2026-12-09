/**
 * The sidereal-vs-tropical page's state beyond the shared sphere sim: the
 * chosen planet and convention, and which lessons show the geocentric sky
 * (the celestial sphere with two longitude scales) or the solar-year page's
 * Sun-centred scene (the precessing axis and the two reference rays). One
 * mutable object the scene reads every frame; the lessons write to it.
 */
import type { AyanStage } from "@vedic-patro/domain/learn/ayanamsha-lab-copy";
import { ayanamshaAt, type AyanSystem, type SkyBody } from "@vedic-patro/domain/learn/ayanamsha-lab";
import type { SphereBook } from "../celestial-sphere/sphere-sim";
import { YEAR_COLORS } from "../solar-year/year-sim";

export type AyanState = {
  body: SkyBody;
  mode: AyanSystem;
};

export const newAyanState = (): AyanState => ({ body: "sun", mode: "lahiri" });

/** Lessons drawn in the Sun-centred scene; the rest are the geocentric sky. */
export const SPACE_STAGES: readonly number[] = [2, 5, 6, 8];
/** Lessons with their own precession clock (years run, the Earth holds its place). */
export const EPOCH_STAGES: readonly number[] = [2, 6];
/** Lessons where the camera rides beside the Earth. */
export const FOLLOW_STAGES: readonly number[] = [2, 6];

/** Same colours as the solar-year page: blue for the equinox (sayana), gold for the stars (nirayana). */
export const AYAN_COLORS = { trop: YEAR_COLORS.sayana, sid: YEAR_COLORS.nirayana, arc: YEAR_COLORS.surya, body: YEAR_COLORS.sun };

/** Simulated seconds per real second each lesson opens with (the sky lessons hold still: one sky, one instant). */
export const AYAN_STAGE_SPEED: Record<AyanStage, number> = { 1: 3600, 2: 0, 3: 3600, 4: 3600, 5: 0, 6: 0, 7: 3600, 8: 0, 9: 3600, 10: 3600 };

/** Teaching rate of the precession clock, years per second; the real rate is one second per second. */
export const TEACH_YEARS_PER_S = 600;
export const REAL_YEARS_PER_S = 1 / (365.25 * 86400);

const SKY = [1, 3, 4, 7, 9, 10];
const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export const AYAN_BOOK: SphereBook = {
  stagesOf: {
    // The sphere's own parts, in the sky lessons.
    poles: SKY,
    celestialEquator: SKY,
    brightStars: SKY,
    // This page's geocentric parts.
    aRings: SKY,
    aArc: SKY,
    aBodies: SKY,
    aLonArcs: [1, 3, 9],
    // The solar-year scene.
    ySun: ALL,
    yOrbit: ALL,
    yEquinox: [2, 5, 6, 8],
    yStellar: [2, 5, 6, 8],
    yRings: [5, 8],
    yLonArcs: [5, 8],
    yAxis: [2, 6],
    yEarthRings: [2, 6],
    yPoleStars: [6],
  },
  // Stars view (celestial north up): high above the ecliptic, so both scales read as rings.
  poses: Object.fromEntries(SKY.map((k) => [k, [2.5, 14, 9.5]])) as Record<number, [number, number, number]>,
  spacePoses: { 2: [-6.5, 5, 11.5], 5: [0, 23, 18], 6: [-4.5, 3.2, 7.5], 8: [0, 23, 18] },
};

/* ── The ayanamsha of the chosen convention, cached per simulated hour ── */

const cache = { key: "", value: 24 };
export function liveAyanamsha(mode: AyanSystem, ms: number): number {
  const key = `${mode}:${Math.floor(ms / 3600000)}`;
  if (cache.key !== key) {
    cache.key = key;
    cache.value = ayanamshaAt(mode, new Date(ms));
  }
  return cache.value;
}
