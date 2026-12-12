// Shared by the web and app versions of the Rashi-from-stars Learn figure: the wheel's geometry.
import { annularSector } from "../wheel";

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const norm = (lon: number) => ((lon % 360) + 360) % 360;

/* ---- geometry ---------------------------------------------------------- */
export const VB = 640;

export const CX = 320;

export const CY = 320;

export const R_ECL = 190;

export const LAT_SCALE = 2.8;

export const R_SLICE_IN = 100;

export const R_SLICE_OUT = 276;

export const R_SPAN_IN = 262;

export const R_SPAN_OUT = 270;

export const R_OUTER_LABEL = 290;

export const R_INNER_LABEL = 116;

/** longitude (deg, CCW, 0 = 3 o'clock) → screen point at radius r */
export function polar(r: number, lonDeg: number): [number, number] {
  const a = (lonDeg * Math.PI) / 180;
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
}

/** annular sector from a0 → a1 (CCW, a1 > a0). */
export const sectorPath = (rIn: number, rOut: number, a0: number, a1: number) => annularSector(polar, rIn, rOut, a0, a1);
