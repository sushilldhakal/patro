// Precession cone figure geometry (web and app).

export const CX = 350;

export const CY = 312;

export const K = 0.34;

/** project (x east, y up, z depth) → screen point.
 * Depth is mirrored (−z·K) so the zodiac runs anti-clockwise, as राशि always do. */
export function proj(x: number, y: number, z: number): [number, number] {
  return [CX + x, CY - z * K - y];
}
