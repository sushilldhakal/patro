// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
import type { SphereSim } from "./sphere-sim";
import { ROT_BOOK } from "./rot-sim";
import { SPHERE_STARS } from "@vedic-patro/domain/learn/celestial-sphere-copy";

/**
 * The book with the camera of `stage` looking down the celestial pole on the
 * demo star's side, in the ground view's coordinates (east +x, zenith +y,
 * north −z): every daily circle is then a true circle round the pole.
 */
export function aimBook(s: SphereSim, starKey: string, stage: number) {
  const st = SPHERE_STARS.find((x) => x.key === starKey) ?? SPHERE_STARS[0]!;
  const sign = st.dec < -5 ? -1 : 1;
  const phi = s.lat * (Math.PI / 180);
  const pose: [number, number, number] = [1.5, sign * Math.sin(phi) * 14.5 + 1, -sign * Math.cos(phi) * 14.5];
  return { ...ROT_BOOK, poses: { ...ROT_BOOK.poses, [stage]: pose } };
}
