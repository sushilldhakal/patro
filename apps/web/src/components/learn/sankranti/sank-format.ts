/** Text forms and small helpers the sankranti lessons share. */
import type { MutableRefObject } from "react";
import { BS_MONTHS_NE, BS_MONTH_NAMES } from "@vedic-patro/domain/calendar/bs-calendar";
import { bsMonthOfRashi, bsYearOfMesha, nepalTzMin, sankrantiYear, splitDuration, type SankSystem } from "@vedic-patro/domain/learn/sankranti-lab";
import { SANK_UI as U, SOLAR_MONTHS } from "@vedic-patro/domain/learn/sankranti-lab-copy";
import { RASHIS } from "@vedic-patro/domain/learn/rashi-zodiac";
import type { Digits, Pick } from "../celestial-sphere/CelestialSphereBody";
import { calDate, localParts, usePoll } from "../celestial-sphere/use-sphere";
import type { SphereSim } from "../celestial-sphere/sphere-sim";
import type { SankState } from "./sank-sim";

export type SimRef = MutableRefObject<SphereSim>;
export type SkRef = MutableRefObject<SankState>;

/* ── Formatting ────────────────────────────────────────────────────── */

/** An instant on a clock: BS date in Nepali (never a Gregorian month name), ISO in English. */
export function fmtAt(ms: number, tzMin: number, ne: boolean, digits: Digits): string {
  const { date, time } = localParts(ms, tzMin);
  return `${digits(calDate(date, ne))} · ${digits(time)}`;
}
export const fmtNpt = (ms: number, ne: boolean, digits: Digits) => fmtAt(ms, nepalTzMin(ms), ne, digits);
export const fmtUtc = (ms: number, ne: boolean, digits: Digits) => `${fmtAt(ms, 0, ne, digits)} UTC`;
/** A date held as UTC midnight (a civil day). */
export const fmtDay = (d: Date, ne: boolean, digits: Digits) => digits(calDate(d.toISOString().slice(0, 10), ne));
export const fmtDur = (ms: number, pick: Pick, digits: Digits) => {
  const { d, h, m } = splitDuration(ms);
  return `${digits(d)} ${pick(U.days)} ${digits(h)} ${pick(U.hours)} ${digits(m)} ${pick(U.minutes)}`;
};
export const fmtDays = (days: number, pick: Pick, digits: Digits) => `${digits(days.toFixed(2))} ${pick(U.days)}`;
export const rashiLabel = (k: number, pick: Pick) => `${RASHIS[k]!.glyph} ${pick(SOLAR_MONTHS[k]!)}`;
export const bsMonthName = (k: number, ne: boolean) => (ne ? BS_MONTHS_NE : BS_MONTH_NAMES)[bsMonthOfRashi(k) - 1]!;
export const yearLabel = (y: number, ne: boolean, digits: Digits) => (ne ? `${U.bsEra.ne} ${digits(bsYearOfMesha(y))} (${U.adEra.ne} ${digits(y)})` : `${y} (BS ${bsYearOfMesha(y)})`);

/** Run a calculation; on failure show the error state instead of breaking the page. */
export function safe<T>(f: () => T): T | null {
  try {
    return f();
  } catch {
    return null;
  }
}

/** The solar year (Gregorian year of its Mesha sankranti) an instant falls in. */
export function solarYearOf(ms: number, sys: SankSystem): number {
  const y = new Date(ms).getUTCFullYear();
  return ms >= sankrantiYear(y, sys)[0]!.ms ? y : y - 1;
}

/** Poll the sim clock (to the minute) and the page state together. */
export function useSnap(simRef: SimRef, sk: SkRef) {
  return usePoll(
    () => ({ ms: Math.floor(simRef.current.timeMs / 60000) * 60000, sys: sk.current.sys, rashi: sk.current.rashi }),
    (a, b) => a.ms === b.ms && a.sys === b.sys && a.rashi === b.rashi,
  );
}

