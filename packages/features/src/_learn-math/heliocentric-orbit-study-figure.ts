// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
import { ORBIT_PRESETS } from "./orbit-math";
import { orbitFromMeanAnomaly } from "./orbit-math";

/** Catalogue keys for ORBIT_MARKERS / ORBIT_PRESETS, in their shared order. */
export const MARKER_KEYS = [
  "learn.study.orbit.winter_solstice",
  "learn.study.orbit.vernal_equinox",
  "learn.study.orbit.summer_solstice",
  "learn.study.orbit.autumnal_equinox",
];

export function nearestPreset(meanDeg: number): { index: number; diff: number } {
  return ORBIT_PRESETS.reduce(
    (best, p, index) => {
      const diff = Math.abs((((meanDeg - p.meanDeg + 180) % 360) + 360) % 360 - 180);
      return diff < best.diff ? { index, diff } : best;
    },
    { index: 0, diff: Infinity },
  );
}

export function seasonKey(meanDeg: number): string {
  const { nuDeg } = orbitFromMeanAnomaly(meanDeg);
  if (nuDeg < 45 || nuDeg >= 315) return "learn.study.orbit.season_winter";
  if (nuDeg < 135) return "learn.study.orbit.season_spring";
  if (nuDeg < 225) return "learn.study.orbit.season_summer";
  return "learn.study.orbit.season_autumn";
}

export function orbitEventKey(meanDeg: number): string {
  const near = nearestPreset(meanDeg);
  if (near.diff < 10) return MARKER_KEYS[near.index]!;
  return seasonKey(meanDeg);
}
