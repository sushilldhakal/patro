// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
export const VB_W = 500;

export const VB_H = 350;

export const CX = VB_W / 2;

export const CY = VB_H / 2;

export const D2R = Math.PI / 180;

/** बैशाख १ at the top, the year running clockwise. */
export const at = (deg: number, r: number): [number, number] => {
  const a = (deg - 90) * D2R;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
};

export function arc(from: number, to: number, rOut: number, rIn: number) {
  const [x1, y1] = at(from, rOut);
  const [x2, y2] = at(to, rOut);
  const [x3, y3] = at(to, rIn);
  const [x4, y4] = at(from, rIn);
  const big = to - from > 180 ? 1 : 0;
  return `M${x1} ${y1} A${rOut} ${rOut} 0 ${big} 1 ${x2} ${y2} L${x3} ${y3} A${rIn} ${rIn} 0 ${big} 0 ${x4} ${y4} Z`;
}
