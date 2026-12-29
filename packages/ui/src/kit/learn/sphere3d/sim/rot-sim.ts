/**
 * The sky-rotation page's state beyond the shared sphere sim: the 15° demo,
 * the bodies on show, the zodiac view and the motion mode. One mutable object
 * the scene reads every frame; the lessons write to it and poll it.
 */
import type { RotStage } from "@vedic-patro/domain/learn/sky-rotation-copy";
import { SKY_BODIES, type SkyBody } from "@vedic-patro/domain/learn/sky-rotation";
import { illustration } from "@vedic-patro/design-tokens";
import { SKY_CULTURE_FIGURES } from "@vedic-patro/domain/astronomy/sky3d/sky-culture";
import { GRAHA_COLOR } from "@vedic-patro/domain/astronomy/sky3d/geocentric-model";
import type { SphereBook } from "./sphere-sim";

/** The star figures drawn on this page: the twelve rashi, and the figures that circle the poles. */
const FIGURE_NAMES = ["7 Sages", "Trishanku", "Dolphin", "Deer Hunter", "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpius", "Bow", "Crocodile", "Aquarius", "Pisces"];
export const ROT_FIGURES = SKY_CULTURE_FIGURES.filter((f) => FIGURE_NAMES.includes(f.en));

export const bodyColor = (k: SkyBody) => GRAHA_COLOR[k];

/** Diurnal-circle colours: never sets, rises and sets, never rises. */
export const CLASS_COLOR = { circumpolar: illustration.green70, risesSets: illustration.amber70, neverRises: illustration.red71 } as const;

export type RotState = {
  /** Key into SPHERE_STARS: the star of the 15° and sidereal-day demos. */
  starKey: string;
  /** Sim time the demo measures from, UTC ms. */
  demoStartMs: number;
  /** Bodies drawn on the sphere. */
  bodies: Record<SkyBody, boolean>;
  selected: SkyBody;
  zodiacView: "signs" | "constellations";
  motion: "daily" | "stars";
  /** Centre of the trails, UTC ms; trails rebuild when the clock drifts far from it. */
  trailCenterMs: number;
  /** Bumped to force the trails to rebuild (body shown/hidden, retrograde demo). */
  trailVersion: number;
  /** Days either side of the trail centre, or null for each body's own default. */
  trailDays: number | null;
};

export const newRotState = (now: number): RotState => ({
  starKey: "regulus",
  demoStartMs: now,
  bodies: Object.fromEntries(SKY_BODIES.map((k) => [k, true])) as Record<SkyBody, boolean>,
  selected: "mars",
  zodiacView: "signs",
  motion: "daily",
  trailCenterMs: now,
  trailVersion: 0,
  trailDays: null,
});

/** Simulated seconds per real second each lesson opens with. */
export const ROT_STAGE_SPEED: Record<RotStage, number> = { 1: 1800, 2: 900, 3: 3600, 4: 3600, 5: 432000, 6: 86400, 7: 1800 };

/** Stars view (the sphere still, the Earth turning) or ground view (the horizon still, the sky turning) per lesson. */
export const ROT_STAGE_VIEW: Record<RotStage, "stars" | "ground"> = { 1: "stars", 2: "ground", 3: "ground", 4: "ground", 5: "stars", 6: "stars", 7: "ground" };

export const ROT_BOOK: SphereBook = {
  stagesOf: {
    horizon: [1, 2, 3, 4, 7],
    observer: [1, 2, 3, 4, 7],
    poles: [1, 2, 3, 4, 5, 6, 7],
    axis: [1, 2, 3, 4, 5],
    celestialEquator: [1, 2, 3, 4, 5, 6, 7],
    ecliptic: [5, 6, 7],
    eclPoints: [5, 6, 7],
    sun: [3, 5],
    tilt: [5],
    meridian: [3],
    brightStars: [2, 3, 4],
    // This page's own parts.
    constellations: [1, 2, 3, 4, 5, 6, 7],
    demoStar: [2, 3],
    diurnal: [4],
    belt: [5, 6, 7],
    bodies: [6, 7],
  },
  poses: {
    1: [9, 6, 15],
    2: [6, 6, 16],
    3: [6, 6, 16],
    4: [16, 4, 9],
    5: [12, 9, 13],
    6: [10, 12, 12],
    7: [7, 6, 15],
  },
};

export const hm = (ms: number) => {
  const m = Math.round(Math.abs(ms) / 60000);
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
};
