// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
import { SYNODIC_MONTH } from "./sun-earth-moon-math";
import { TROPICAL_YEAR } from "./sun-earth-moon-math";

export const RAD = Math.PI / 180;

export const ED = {
  W: 1280,
  H: 1080,
  /** Extra viewBox padding so Earth’s monthly arc and moon orbit never clip. */
  padT: 160,
  padL: 24,
  padR: 24,
  padB: 48,
  sunX: 110,
  sunY: 520,
  sunR: 66,
  /** Earth at औंसी (E = 0) — baseline for the lunar-month arc. */
  earthX0: 710,
  earthY0: 520,
  earthR: 60,
  R: 276,
  ringIn: 250,
  ringOut: 302,
  degR: 332,
  moonR: 22,
} as const;

export const SUN_EARTH_D = ED.earthX0 - ED.sunX;

export const MAX_SWEEP_PTS = 40;

export const MAX_EARTH_TRAVEL_PTS = 32;

/** Earth travels this many degrees around the Sun during one synodic month (~29.5 d). */
export const EARTH_ARC_SYNODIC = (360 * SYNODIC_MONTH) / TROPICAL_YEAR;

/** Earth’s heliocentric arc (°) after `day` elapsed synodic days (may span multiple months). */
export function earthOrbitDegFromLunarDay(day: number): number {
  return (day / SYNODIC_MONTH) * EARTH_ARC_SYNODIC;
}

export function earthPosFromLunarDay(day: number): [number, number] {
  const a = earthOrbitDegFromLunarDay(day) * RAD;
  return [ED.sunX + SUN_EARTH_D * Math.cos(a), ED.sunY - SUN_EARTH_D * Math.sin(a)];
}

export function sunDirFromEarth(ex: number, ey: number): number {
  return (((Math.atan2(-(ED.sunY - ey), ED.sunX - ex) / RAD) % 360) + 360) % 360;
}

export function moonAngle(E: number, ex: number, ey: number): number {
  return sunDirFromEarth(ex, ey) + E;
}

export const edPos = (E: number, r: number, ex: number, ey: number): [number, number] => {
  const a = moonAngle(E, ex, ey) * RAD;
  return [ex + r * Math.cos(a), ey - r * Math.sin(a)];
};

export function buildMoonSweepPath(d0: number, d1: number, arcR: number): string {
  if (d1 <= d0) return "";
  const pts: string[] = [];
  const steps = MAX_SWEEP_PTS;
  for (let i = 0; i <= steps; i++) {
    const d = d0 + (i / steps) * (d1 - d0);
    const e = ((d % SYNODIC_MONTH) / SYNODIC_MONTH) * 360;
    const [ex, ey] = earthPosFromLunarDay(d);
    const [x, y] = edPos(e, arcR, ex, ey);
    pts.push((i === 0 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1));
  }
  return pts.join(" ");
}

export function buildEarthTraveledPath(elapsedDay: number): string {
  if (elapsedDay <= 0) return "";
  const pts: string[] = [];
  const steps = MAX_EARTH_TRAVEL_PTS;
  for (let i = 0; i <= steps; i++) {
    const day = (i / steps) * elapsedDay;
    const a = earthOrbitDegFromLunarDay(day) * RAD;
    const x = ED.sunX + SUN_EARTH_D * Math.cos(a);
    const y = ED.sunY - SUN_EARTH_D * Math.sin(a);
    pts.push((i === 0 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1));
  }
  return pts.join(" ");
}

export function earthOrbitDegFromElongation(E: number): number {
  return (E / 360) * EARTH_ARC_SYNODIC;
}

export function lunarDayFromElongation(E: number, monthStart: number): number {
  return monthStart + ((((E % 360) + 360) % 360) / 360) * SYNODIC_MONTH;
}

export function computeSweepSegments(elapsedDay: number, arcR: number): { d: string; opacity: number }[] {
  const completeMonths = Math.floor(elapsedDay / SYNODIC_MONTH);
  const segments: { d: string; opacity: number }[] = [];
  for (let m = 0; m < completeMonths; m++) {
    const path = buildMoonSweepPath(m * SYNODIC_MONTH, (m + 1) * SYNODIC_MONTH, arcR);
    if (path) segments.push({ d: path, opacity: 0.5 });
  }
  const partialStart = completeMonths * SYNODIC_MONTH;
  if (elapsedDay > partialStart + 0.02) {
    const path = buildMoonSweepPath(partialStart, elapsedDay, arcR);
    if (path) segments.push({ d: path, opacity: 1 });
  }
  return segments;
}

export function elongationFromLunarDay(day: number): number {
  return ((day % SYNODIC_MONTH) / SYNODIC_MONTH) * 360;
}
