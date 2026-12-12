// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
import type { Digits } from "./text";
import { wrap360 } from "@vedic-patro/domain/learn/celestial-sphere";

export const W = 300;

export const CX = W / 2;

export const polar = (lon: number, r: number) => [CX + r * Math.cos(-lon * (Math.PI / 180)), CX + r * Math.sin(-lon * (Math.PI / 180))] as const;

export const sector = (from: number, to: number, r0: number, r1: number) => {
  const [a, b] = polar(from, r1);
  const [c, d] = polar(to, r1);
  const [e, f] = polar(to, r0);
  const [g, h] = polar(from, r0);
  const large = wrap360(to - from) > 180 ? 1 : 0;
  return `M${a},${b} A${r1},${r1} 0 ${large} 0 ${c},${d} L${e},${f} A${r0},${r0} 0 ${large} 1 ${g},${h} Z`;
};

export const R2 = 150;

export const C2 = R2;

export const pol2 = (lon: number, r: number) => [C2 + r * Math.cos((-lon + 90) * (Math.PI / 180)), C2 - r * Math.sin((-lon + 90) * (Math.PI / 180))] as const;

export const sec2 = (from: number, to: number, r0: number, r1: number) => {
  const [a, b] = pol2(from, r1);
  const [c, d] = pol2(to, r1);
  const [e, f] = pol2(to, r0);
  const [g, h] = pol2(from, r0);
  return `M${a},${b} A${r1},${r1} 0 0 1 ${c},${d} L${e},${f} A${r0},${r0} 0 0 0 ${g},${h} Z`;
};

export const dm = (deg: number, digits: Digits) => {
  const d = Math.floor(deg + 1e-9);
  const m = Math.round((deg - d) * 60);
  return digits(m === 60 ? `${d + 1}°` : m ? `${d}°${String(m).padStart(2, "0")}′` : `${d}°`);
};
