// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
import { planePtSun } from "./eclipse-math";

export function sunOrbitPath(radius: number, step = 4): string {
  const pts: string[] = [];
  for (let a = 0; a <= 360; a += step) {
    const p = planePtSun(a, radius);
    pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }
  return `M${pts.join(" L")} Z`;
}
