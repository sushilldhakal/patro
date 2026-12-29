// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
import { toNepaliDigits } from "@vedic-patro/domain/panchanga/panchanga-format";

export const RAD = Math.PI / 180;

export const VB = { W: 1240, H: 860 };

export const CX = 620;

export const CY = 446;

export const EL = 26 * RAD; // viewing elevation (keeps the tilted ring off edge-on)

export const SE = Math.sin(EL);

export const CE = Math.cos(EL);

export const RD = 498; // ecliptic disc radius

export const RM = 270; // Moon-orbit radius

export const INC = 22 * RAD; // drawn tilt (exaggerated from ~5°)

export const CI = Math.cos(INC);

export const SI = Math.sin(INC);

export const fmt = (n: string | number) => toNepaliDigits(n);

export const norm360 = (a: number) => ((a % 360) + 360) % 360;

export const angDiff = (a: number, b: number) => Math.abs(((a - b + 180) % 360) - 180);

export interface Pt {
  x: number;
  y: number;
  depth: number;
  Z: number;
}

export function proj(X: number, Y: number, Z: number): Pt {
  return { x: CX + X, y: CY - (Y * SE + Z * CE), depth: Y, Z };
}

/** Moon-orbit point at argument-of-latitude u (deg from ascending node), node Ω (deg). */
export function orbitPt(u: number, omega: number): Pt {
  const ur = u * RAD;
  const O = omega * RAD;
  const cu = Math.cos(ur);
  const su = Math.sin(ur);
  const X = RM * (Math.cos(O) * cu - Math.sin(O) * su * CI);
  const Y = RM * (Math.sin(O) * cu + Math.cos(O) * su * CI);
  const Z = RM * su * SI;
  return proj(X, Y, Z);
}

/** In-ecliptic-plane point (Z = 0) at planar angle a (deg), radius r. */
export function planePt(a: number, r: number): Pt {
  const ar = a * RAD;
  return proj(r * Math.cos(ar), r * Math.sin(ar), 0);
}

/** Deterministic starfield for the space backdrop (stable across renders). */
export const STARS = (() => {
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  return Array.from({ length: 110 }, () => ({
    x: +(rnd() * VB.W).toFixed(1),
    y: +(rnd() * VB.H).toFixed(1),
    r: +(0.5 + rnd() * 1.7).toFixed(2),
    o: +(0.2 + rnd() * 0.6).toFixed(2),
  }));
})();

/** Half-disc outlines of the ecliptic plane (far = behind Earth, near = in front). */
export const DISC = (() => {
  const sample = (a0: number, a1: number) => {
    const pts: string[] = [];
    for (let a = a0; a <= a1; a += 6) {
      const p = planePt(a, RD);
      pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    }
    return `M${pts.join(" L")} Z`;
  };
  return { far: sample(0, 180), near: sample(180, 360) };
})();
