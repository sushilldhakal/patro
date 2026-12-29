// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
export const rashiIndex = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30);

/** in-plane angle (deg): sidereal longitude λ → screen direction (मेष ०° at top). */
export const alphaOf = (lonSid: number) => lonSid + 90;

/** project an ecliptic-plane direction (z = 0) at in-plane angle α, scaled by f. */
export function projPlane(alphaDeg: number, f: number): [number, number] {
  const a = alphaDeg * D2R;
  return [CX + RX * f * Math.cos(a), CY - RY * f * Math.sin(a)];
}

export const D2R = Math.PI / 180;

export const CX = 450;

export const CY = 268;

export const RX = 300;

export const RY = 134;

 // ecliptic vertical radius (perspective squash)
export const ZY = 104;

/** project a full 3-vector (unit-ish) to screen. +z = ecliptic north (up). */
export function proj3(x: number, y: number, z: number, f = 1): [number, number] {
  return [CX + RX * f * x, CY - RY * f * y - ZY * f * z];
}

