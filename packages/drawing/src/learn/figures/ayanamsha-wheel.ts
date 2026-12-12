// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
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

export const pt = (r: number, l: number) => polar(r, l).map((n) => n.toFixed(2)).join(",");
