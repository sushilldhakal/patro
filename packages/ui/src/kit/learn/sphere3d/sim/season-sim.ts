/**
 * The seasons page's state beyond the shared sphere sim, and the geometry of
 * its Sun-centred scene. World coordinates of that scene: the ecliptic plane
 * is horizontal, ecliptic north is +y, and ecliptic (x, y, z) sits at world
 * (x, z, −y) — the same turn the sphere's stars view gives the equatorial
 * frame, so the two pictures share one sky.
 */
import { sunLongitude } from "@vedic-patro/domain/learn/celestial-sphere";
import { solarDeclination, sunDistanceAU } from "@vedic-patro/domain/learn/seasons";
import type { SeasonStage } from "@vedic-patro/domain/learn/seasons-copy";
import type { SphereBook, SphereSim } from "./sphere-sim";
import { SEASON_UI } from "@vedic-patro/domain/learn/seasons-copy";
import type { Pick as CopyPick } from "./text";

const DEG = Math.PI / 180;

/** Scene units per astronomical unit (the Earth's radius is 1: sizes are not to scale, the orbit's shape is). */
export const AU_UNITS = 14;
export const SUN_RADIUS = 2.6;

export type SeasonState = {
  /** The axial tilt being shown, deg: the true obliquity, or 0 in the experiment. */
  tilt: number;
  /** The tilt as drawn, eased toward `tilt` by the scene. */
  shownTilt: number;
  hemisphere: "north" | "south";
  /** The camera rides along with the Earth (looking at it from beside its orbit). */
  follow: boolean;
  /** A glide of the clock to an event: from/to UTC ms, t in 0..1. */
  seek: { from: number; to: number; t: number } | null;
};

export const TRUE_TILT = 23.44;

export const newSeasonState = (): SeasonState => ({ tilt: TRUE_TILT, shownTilt: TRUE_TILT, hemisphere: "north", follow: false, seek: null });

/** Earth's heliocentric ecliptic longitude, deg (opposite the Sun's geocentric one). */
export const earthLongitude = (date: Date) => sunLongitude(date) + 180;

/** The Earth's place in the scene at an instant. */
export function earthAt(date: Date): [number, number, number] {
  const L = earthLongitude(date) * DEG;
  const r = sunDistanceAU(date) * AU_UNITS;
  return [r * Math.cos(L), 0, -r * Math.sin(L)];
}

/** Simulated seconds per real second each lesson opens with. */
export const SEASON_STAGE_SPEED: Record<SeasonStage, number> = { 1: 864000, 2: 432000, 3: 864000, 4: 3600, 5: 864000, 6: 864000, 7: 86400 };
/** Lessons that open Sun-centred; the rest open on the Earth-centred sphere. */
export const SPACE_STAGES: readonly number[] = [1, 2, 3, 4];
/** Lessons where the camera rides beside the Earth. */
export const FOLLOW_STAGES: readonly number[] = [2, 4];

const ALL = [1, 2, 3, 4, 5, 6, 7];

export const SEASON_BOOK: SphereBook = {
  stagesOf: {
    // The sphere, when the Earth-centred view is on.
    poles: ALL,
    axis: ALL,
    celestialEquator: ALL,
    ecliptic: ALL,
    eclPoints: ALL,
    sun: ALL,
    tilt: [5],
    belt: [5, 6, 7],
    constellations: [5, 7],
    // The Sun-centred scene.
    hSun: ALL,
    hOrbit: ALL,
    hPlane: [1, 2, 3, 5, 6, 7],
    hMarkers: [1, 3, 5, 6, 7],
    hApsides: [2],
    hAxis: ALL,
    hHemi: [2, 3],
    hRays: [2, 3, 4],
    hTerminator: [2, 3, 4],
    hObserver: [4],
  },
  // Earth-centred (the stars view: the celestial pole up).
  poses: { 1: [12, 9, 13], 2: [12, 9, 13], 3: [12, 9, 13], 4: [12, 9, 13], 5: [11, 8, 14], 6: [2, 15, 9], 7: [12, 6, 13] },
  // Sun-centred: from above the orbit, or (riding along) beside the Earth with the Sun to its left.
  spacePoses: { 1: [0, 19, 27], 2: [-2.7, 1.9, 6.6], 3: [0, 22, 24], 4: [-2.2, 1.3, 4.6], 5: [0, 19, 27], 6: [0, 19, 27], 7: [0, 19, 27] },
};

/** Point the camera's focus and heading at what the stage looks at, now (the scene keeps them current). */
export function aim(s: SphereSim, season: SeasonState) {
  const ride = s.space && season.follow;
  s.focus = ride ? earthAt(new Date(s.timeMs)) : [0, 0, 0];
  s.heading = ride ? earthLongitude(new Date(s.timeMs)) * DEG : 0;
}

export const hm = (hours: number, pick: CopyPick) => {
  const m = Math.round(hours * 60);
  return `${Math.floor(m / 60)}${pick(SEASON_UI.hourShort)} ${String(m % 60).padStart(2, "0")}${pick(SEASON_UI.minuteShort)}`;
};

/** The Sun's declination for a date with the tilt the page is showing. */
export const declOf = (ms: number, tilt: number) => solarDeclination(sunLongitude(new Date(ms)), tilt);
