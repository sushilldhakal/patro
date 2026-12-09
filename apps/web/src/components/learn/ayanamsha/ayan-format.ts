/** Text forms the sidereal-vs-tropical lessons share. */
import { RASHIS } from "@vedic-patro/domain/learn/rashi-zodiac";
import { divisionOf } from "@vedic-patro/domain/learn/ayanamsha-lab";
import { AYAN_UI as U } from "@vedic-patro/domain/learn/ayanamsha-lab-copy";
import { formatDms } from "@vedic-patro/domain/learn/celestial-sphere";
import { NAKSHATRA_NAMES, NAKSHATRA_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import type { Digits, Pick } from "../celestial-sphere/CelestialSphereBody";

export const rashiName = (k: number, pick: Pick) => `${RASHIS[k]!.glyph} ${pick({ ne: RASHIS[k]!.ne, en: RASHIS[k]!.en })}`;
export const nakName = (k: number, pick: Pick) => pick({ ne: NAKSHATRA_NAMES_NE[k]!, en: NAKSHATRA_NAMES[k]! });
/** "15° 12′ 30″ ♓ Meena" style: degrees inside the rashi, then the rashi. */
export const inRashi = (lon: number, pick: Pick, digits: Digits) => {
  const d = divisionOf(lon);
  return `${digits(formatDms(d.degInRashi, false))} ${rashiName(d.rashi, pick)}`;
};
/** An astronomical year as CE/BCE. */
export const yearText = (y: number, pick: Pick, digits: Digits) => (y <= 0 ? `${digits(1 - y)} ${pick(U.bce)}` : `${digits(y)} ${pick(U.ce)}`);

