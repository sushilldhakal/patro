/**
 * Shared by the Moon pages' scene and readouts: the scene angles of the Sun
 * and Moon as seen from the Earth (cached per simulated minute) and the colours.
 */
import { illustration } from "@vedic-patro/design-tokens";
import { moonLatitude, sunMoon } from "@vedic-patro/domain/learn/lunar-lab";
import { SANK_COLORS as C, sidZero } from "../sankranti/sank-sim";

export const LUNAR_COLORS = { moon: illustration.violet70, sun: C.sun, tithi: C.sid, nak: C.trop, arc: C.arc, yoga: illustration.teal55, karana: illustration.sky91 };

/** Scene angles of the Sun and Moon as seen from the Earth, cached per simulated minute (the series is not free). */
const cache = { min: Number.NaN, sun: 0, moon: 0, lat: 0, zero: 0 };
export function anglesAt(ms: number) {
  const min = Math.floor(ms / 60000);
  if (min !== cache.min) {
    const { sun, moon } = sunMoon(ms);
    const zero = sidZero("lahiri", ms);
    Object.assign(cache, { min, sun: zero + sun, moon: zero + moon, lat: moonLatitude(ms), zero });
  }
  return cache;
}

