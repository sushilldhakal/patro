/**
 * The sankranti page's state beyond the shared sphere sim, and where its rings
 * sit in the solar-year page's Sun-centred scene (star-fixed frame: ecliptic
 * of J2000, world +y to the ecliptic pole; see ../solar-year/year-sim). The
 * tropical ring turns with the equinox (−precession), the sidereal ring sits
 * at the chosen system's zero; both come from @vedic-patro/domain, so the ring,
 * the Sun's sight line and every readout use the same longitude.
 */
import { centuriesOf, precessionDeg } from "@vedic-patro/domain/learn/solar-year";
import { ayanamshaOfSystem, wrap360, type SankSystem } from "@vedic-patro/domain/learn/sankranti-lab";
import { SANK_UI, type SankStage } from "@vedic-patro/domain/learn/sankranti-lab-copy";
import { YEAR_UI } from "@vedic-patro/domain/learn/solar-year-copy";
import type { SphereBook } from "../celestial-sphere/sphere-sim";
import { YEAR_COLORS } from "../solar-year/year-sim";

export type SankState = {
  sys: SankSystem;
  /** The selected sankranti / solar month (0 = Mesha). */
  rashi: number;
  /** Longitudes (on both rings) where the ayanamsha arc is drawn. */
  offsets: number[];
};

export const newSankState = (rashi: number): SankState => ({ sys: "lahiri", rashi, offsets: [] });

export const SANK_COLORS = { trop: YEAR_COLORS.sayana, sid: YEAR_COLORS.nirayana, arc: YEAR_COLORS.surya, sun: YEAR_COLORS.sun, path: YEAR_COLORS.earthPath };

/** The sankranti each lesson is about (null: follow the Sun). */
export const STAGE_RASHI: Partial<Record<SankStage, number>> = { 3: 0, 5: 0, 6: 3, 8: 3, 9: 9, 10: 9 };
/** Where each lesson draws the ayanamsha arc. */
export const STAGE_OFFSETS: Record<SankStage, number[]> = { 1: [], 2: [], 3: [], 4: [], 5: [0], 6: [90], 7: [], 8: [90, 270], 9: [], 10: [270] };
/** Lessons that show the tropical ring too. */
const BOTH = [5, 6, 8, 10];
const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export const SANK_BOOK: SphereBook = {
  stagesOf: {
    // The solar-year scene's Sun, orbit, Earth and sight line.
    ySun: ALL,
    yOrbit: ALL,
    ySight: ALL,
    // This page's parts.
    sSid: ALL,
    sTrop: BOTH,
    sSeason: ALL,
    sSel: ALL,
    sProgress: [1, 2, 3, 4, 7, 9],
    sOffset: BOTH,
  },
  poses: Object.fromEntries(ALL.map((k) => [k, [0, 26, 20]])) as Record<number, [number, number, number]>,
  spacePoses: Object.fromEntries(ALL.map((k) => [k, BOTH.includes(k) ? [0, 27, 15] : [0, 25, 19]])) as Record<number, [number, number, number]>,
};

/** Simulated seconds per real second offered for the annual journey. */
export const SANK_SPEEDS = [
  { value: 3600, label: SANK_UI.speedHour },
  { value: 86400, label: YEAR_UI.speedDay },
  { value: 864000, label: YEAR_UI.speedTenDays },
  { value: 2592000, label: YEAR_UI.speedMonth },
];

/* ── Ring angles in the star frame, cached per simulated hour ───────── */

const cache = { key: "", trop: 0, sid: 0 };
function zeros(sys: SankSystem, ms: number) {
  const key = `${sys}:${Math.floor(ms / 3600000)}`;
  if (cache.key !== key) {
    const p = precessionDeg(centuriesOf(new Date(ms)));
    cache.key = key;
    cache.trop = wrap360(-p);
    cache.sid = wrap360(ayanamshaOfSystem(ms, sys) - p);
  }
  return cache;
}
/** Star-frame angle of tropical 0° (the March equinox direction). */
export const tropZero = (sys: SankSystem, ms: number) => zeros(sys, ms).trop;
/** Star-frame angle of the system's sidereal 0° (start of Mesha). */
export const sidZero = (sys: SankSystem, ms: number) => zeros(sys, ms).sid;
