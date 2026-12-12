// Text and clock hooks the lunar-month lessons share (web and app).
import { useMemo } from "react";
import type { Bi } from "@vedic-patro/domain/learn/article-schema";
import { DAY, prevNewMoon, tithiAt, tithisOfMonth, type TithiNow } from "@vedic-patro/domain/learn/lunar-lab";
import { LUNAR_UI as L } from "@vedic-patro/domain/learn/lunar-lab-copy";
import { NAKSHATRA_NAMES, NAKSHATRA_NAMES_NE, TITHI_NAMES, TITHI_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { safe, type Base, type SimRef } from "./sank-format";
import { usePoll } from "./use-sphere";

/** What these helpers read from a lesson page: the sim clock and the page language. */
export type LessonKit = { simRef: SimRef; base: Base };

export const useMinute = (k: LessonKit) => usePoll(() => Math.floor(k.simRef.current.timeMs / 60000) * 60000);

export const HOUR = 3600000;


export const pakshaName = (index: number, pick: (v: Bi) => string) => pick(index < 15 ? L.shukla : L.krishna);

export const nakName = (k: number, ne: boolean) => (ne ? NAKSHATRA_NAMES_NE : NAKSHATRA_NAMES)[k]!;

export const hoursText = (ms: number, k: LessonKit) => `${k.base.digits((ms / HOUR).toFixed(1))} ${k.base.pick(L.hours)}`;

export const daysText = (ms: number, k: LessonKit, dp = 2) => `${k.base.digits((ms / DAY).toFixed(dp))} ${k.base.pick(L.days)}`;

export function useTithi(k: LessonKit): TithiNow | null {
  const ms = useMinute(k);
  return useMemo(() => safe(() => tithiAt(ms)), [ms]);
}

/** The month (new moon to new moon) the clock is in, its tithis solved once per month. */
export function useMonth(k: LessonKit) {
  const ms = useMinute(k);
  const hour = Math.floor(ms / HOUR);
  const nm = useMemo(() => safe(() => prevNewMoon(hour * HOUR)), [hour]);
  const tithis = useMemo(() => (nm === null ? null : safe(() => tithisOfMonth(nm))), [nm]);
  return { ms, nm, tithis };
}

export const tithiName = (t: { index: number }, pick: (v: Bi) => string, ne: boolean) => (t.index === 29 ? pick(L.amavasya) : (ne ? TITHI_NAMES_NE : TITHI_NAMES)[t.index % 15]!);
