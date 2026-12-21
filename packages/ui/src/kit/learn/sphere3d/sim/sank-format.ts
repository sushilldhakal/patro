/** Text forms and small helpers the sankranti lessons share. */
import type { MutableRefObject } from "react";
import { BS_MONTHS_NE, BS_MONTH_NAMES } from "@vedic-patro/domain/calendar/bs-calendar";
import { bsMonthOfRashi, bsYearOfMesha, nepalTzMin, sankrantiYear, splitDuration, type SankSystem } from "@vedic-patro/domain/learn/sankranti-lab";
import { SANK_UI as U, SOLAR_MONTHS } from "@vedic-patro/domain/learn/sankranti-lab-copy";
import { RASHIS } from "@vedic-patro/domain/learn/rashi-zodiac";
import type { Digits, Pick } from "./text";
import { calDate, localParts, usePoll } from "./use-sphere";
import type { SphereSim } from "./sphere-sim";
import type { SankState } from "./sank-sim";
import type { ArticleData } from "@vedic-patro/domain/learn/article-schema";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { DATA_ARTICLES } from "@vedic-patro/domain/learn/articles/index";
import { BAISAKH_UI as B } from "@vedic-patro/domain/learn/baisakh-lab-copy";

export type SimRef = MutableRefObject<SphereSim>;
/** The page language: copy picker, digits and whether it is Nepali. */
export type Base = { pick: Pick; digits: Digits; ne: boolean };
/** One article section, read as its own lesson. */
export type Section = { slug: string; part: number; stage: number; article: ArticleData; offset: number };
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

export function sectionsOf(page: MergedPage): Section[] {
  const out: Section[] = [];
  page.parts.forEach((p, part) => {
    const a = DATA_ARTICLES[p.slug];
    if (!a) return;
    a.sections.forEach((sec, i) => {
      out.push({ slug: `${p.slug}-${i + 1}`, part, stage: out.length + 1, offset: i, article: { ...a, sections: [sec] } as ArticleData });
    });
  });
  return out;
}

/** A sidereal longitude as "rashi deg°", rounded first so 179.99° reads Tula 0.0°, not Kanya 30.0°. */
export const placeOf = (lon: number, { pick, digits }: Base) => {
  const l = (Math.round(lon * 10) / 10) % 360;
  return `${rashiLabel(Math.floor(l / 30), pick)} ${digits((l % 30).toFixed(1))}°`;
};

/** An instant on the Nepal clock as an AD date (Nepali: month number, never an English month name). */
export const adAt = (ms: number, { ne, digits }: Base) => {
  const { date, time } = localParts(ms, nepalTzMin(ms));
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return ne ? `${B.ad.ne} ${digits(y)} ${digits(m)} ${B.monthNo.ne} ${digits(d)} ${B.dayNo.ne} · ${digits(time)}` : `${date} · ${time}`;
};

/** Days between Mesha and the equinox, as "same day" or "n days after/before". */
export const gapText = (days: number, { pick, digits }: Base) => (Math.abs(days) < 0.5 ? pick(B.sameDay) : `${fmtDays(Math.abs(days), pick, digits)} ${pick(days < 0 ? B.before : B.after)}`);
