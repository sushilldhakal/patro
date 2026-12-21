// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const AXIS_Y = 384;

export const EARTH_X = 1016;

export const EARTH_R = 112;

export const OFF_MAX = EARTH_R + 64; // vertical sweep range of the shadow centre

export const RS = 62; // Sun radius inside the observer inset

export type SolType = "total" | "annular" | "partial" | "none";

/** Circle–circle overlap area as a fraction of the first (Sun) circle's area. */
export function overlapFrac(R: number, r: number, d: number): number {
  if (d >= R + r) return 0;
  if (d <= Math.abs(R - r)) return Math.min(1, (r * r) / (R * R));
  const R2 = R * R;
  const r2 = r * r;
  const d2 = d * d;
  const a1 = R2 * Math.acos((d2 + R2 - r2) / (2 * d * R));
  const a2 = r2 * Math.acos((d2 + r2 - R2) / (2 * d * r));
  const a3 = 0.5 * Math.sqrt((-d + r + R) * (d + r - R) * (d - r + R) * (d + r + R));
  return (a1 + a2 - a3) / (Math.PI * R2);
}

export interface Model {
  offset: number;
  moonY: number;
  ratio: number;
  apexX: number;
  type: SolType;
  coverage: number;
  sep: number; // Moon-centre offset over the Sun in inset units
  rM: number; // Moon radius in inset units
  distanceKm: number;
}

export function computeModel(t: number, d: number): Model {
  const offset = (t - 0.5) * 2 * OFF_MAX; // sweeps top → bottom across Earth
  const moonY = AXIS_Y + offset;
  const ratio = lerp(1.06, 0.94, d); // apparent Moon / Sun size
  const apexFrac = (ratio - 0.94) / (1.06 - 0.94);
  const apexX = lerp(EARTH_X - 150, EARTH_X + 56, apexFrac);

  const rM = RS * ratio;
  const sep = clamp((offset / EARTH_R) * (RS + rM), -(RS + rM), RS + rM);
  const dsep = Math.abs(sep);
  const coverage = overlapFrac(RS, rM, dsep);

  let type: SolType = "none";
  if (dsep <= rM - RS && ratio >= 1) type = "total";
  else if (dsep <= RS - rM && ratio < 1) type = "annular";
  else if (coverage > 0.004) type = "partial";

  return { offset, moonY, ratio, apexX, type, coverage, sep, rM, distanceKm: Math.round(lerp(356500, 406700, d)) };
}
