// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
import type { Digits } from "./text";
import type { Pick } from "./text";
import { BS_MONTHS_NE } from "@vedic-patro/domain/calendar/bs-calendar";
import { TITHI_NAMES } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { TITHI_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { YEAR_UI as U } from "@vedic-patro/domain/learn/solar-year-copy";
import { adToBS } from "@vedic-patro/domain/calendar/bs-calendar";
import { bsToAdOrNull } from "@vedic-patro/domain/calendar/bs-calendar";
import { localParts } from "./use-sphere";
import { nepalCivilDay } from "@vedic-patro/domain/learn/solar-year";
import { splitDays } from "@vedic-patro/domain/learn/solar-year";

export const NPT = 345;

/** "365 d 5 h 48 m 45.2 s" (whole days left out when zero). */
export function dur(days: number, pick: Pick, digits: Digits, secDigits = 1) {
  const p = splitDays(days);
  const parts = [p.d ? `${p.d}${pick(U.daysShort)}` : "", p.d || p.h ? `${p.h}${pick(U.hoursShort)}` : "", `${p.m}${pick(U.minutesShort)}`, `${p.s.toFixed(secDigits)}${pick(U.secondsShort)}`];
  return digits(parts.filter(Boolean).join(" "));
}

/** A BS date, or null outside the bundled table (the converter would quietly clamp). */
export function safeBs(ms: number): { year: number; month: number; day: number } | null {
  const day = nepalCivilDay(ms);
  const b = adToBS(day);
  return bsToAdOrNull(b.year, b.month, b.day)?.getTime() === day.getTime() ? b : null;
}

/** An instant on Nepal's clock: BS date in Nepali (never an English month), ISO date in English. */
export function when(ms: number, ne: boolean, digits: Digits, withTime = true) {
  const { date, time } = localParts(ms, NPT);
  const bs = ne ? safeBs(ms) : null;
  const d = bs ? `${bs.year} ${BS_MONTHS_NE[bs.month - 1]} ${bs.day}` : date;
  return digits(withTime ? `${d} ${time}` : d);
}

export function tithiName(n: number, ne: boolean, pick: Pick) {
  const names = ne ? TITHI_NAMES_NE : TITHI_NAMES;
  if (n === 30) return pick(U.amavasya);
  if (n === 15) return names[14]!;
  return `${pick(n < 15 ? U.shukla : U.krishna)} ${names[(n - 1) % 15]}`;
}

export const yearLabel = (y: number, pick: Pick, digits: Digits) => {
  const r = Math.round(y);
  return r <= 0 ? `${pick(U.bce)} ${digits(1 - r)}` : `${digits(r)} ${pick(U.ce)}`;
};
