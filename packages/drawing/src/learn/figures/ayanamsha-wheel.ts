// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
import { annularSector } from "../wheel";
/* CE → बिक्रम सम्वत् (Vikram Sambat runs ≈ 57 years ahead). Internal ayanāṁśa
 * math stays in CE; only the year readout is shown in वि.सं. */
export const ceToBs = (ce: number) => Math.round(ce) + 57;

export const CX = 320;

export const CY = 318;

/** longitude (deg, CCW, 0 = 3 o'clock) → screen point at radius r */
export function polar(r: number, lonDeg: number): [number, number] {
  const a = (lonDeg * Math.PI) / 180;
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
}

/** annular sector from a0 → a1 (CCW, a1 > a0). */
export const sectorPath = (rIn: number, rOut: number, a0: number, a1: number) => annularSector(polar, rIn, rOut, a0, a1);

export const pt = (r: number, l: number) => polar(r, l).map((n) => n.toFixed(2)).join(",");

export function computeModel(year: number, sys: SystemKey, graha: number): Model {
  const A = ayanamsha(year, sys);
  return { year, sys, A, graha, equinoxLon: (360 - (A % 360)) % 360 };
}

/* precession rate, degrees / year (≈ 50.2879″) */
export const RATE = 50.2879 / 3600;

/* each system's ayanāṁśa at year 2000 CE (degrees) */
export const SYSTEMS = {
  lahiri: { key: "learn.study.ayanamsha.system_lahiri", base2000: 23.85 },
  raman: { key: "learn.study.ayanamsha.system_raman", base2000: 22.5 },
  kp: { key: "learn.study.ayanamsha.system_kp", base2000: 23.71 },
} as const;

export type SystemKey = keyof typeof SYSTEMS;

export interface Model {
  year: number;
  sys: SystemKey;
  A: number; // ayanāṁśa, deg
  graha: number; // sidereal longitude of the sample graha, deg
  equinoxLon: number; // sidereal longitude of the spring-equinox point
}

export function ayanamsha(year: number, sys: SystemKey): number {
  return Math.max(0, SYSTEMS[sys].base2000 + (year - 2000) * RATE);
}
