// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
import { SEM } from "./sun-earth-moon-math";
import { pol } from "./sun-earth-moon-math";

export function semArc(L0: number, L1: number, r0: number, r1: number): string {
  const [x1, y1] = pol(SEM.cx, SEM.cy, r1, L0);
  const [x2, y2] = pol(SEM.cx, SEM.cy, r1, L1);
  const [x3, y3] = pol(SEM.cx, SEM.cy, r0, L1);
  const [x4, y4] = pol(SEM.cx, SEM.cy, r0, L0);
  const large = L1 - L0 > 180 ? 1 : 0;
  return `M${x1},${y1} A${r1},${r1} 0 ${large} 1 ${x2},${y2} L${x3},${y3} A${r0},${r0} 0 ${large} 0 ${x4},${y4} Z`;
}

export function radialLine(deg: number, r0: number, r1: number) {
  const [x0, y0] = pol(SEM.cx, SEM.cy, r0, deg);
  const [x1, y1] = pol(SEM.cx, SEM.cy, r1, deg);
  return { x0, y0, x1, y1 };
}
