/**
 * Day-browse URL + API identity — Julian Day is the neutral key.
 *
 * - `inputEra` + year/month/day — shareable page URL identity (JD stays on the server)
 * - `era` — display calendar only (does NOT parse path/date keys); `language` is the UI language,
 *   never derived from the era
 *
 * Month/year browse (`EraSelection` in era.ts) still uses era + y/m as grid coordinates.
 */

import {
  calendarForEra,
  eraForCalendar,
  getCalendarSystem,
  type CalendarSystem,
} from "@vedic-patro/domain/calendar/calendar-system";
import {
  isEra,
  type Era,
  type Language,
} from "@vedic-patro/domain/calendar/era";
import { adToBS, bsToAdOrNull, getBSMonthLength } from "@vedic-patro/domain/calendar/bs-calendar";
import { rememberedMonth } from "@vedic-patro/domain/calendar/remembered-browse";
import { civilIsoFromDate, parseCivilIso } from "@vedic-patro/domain/calendar/patro-day";

import type { PatroDayFetchState, PatroDisplayContext } from "@vedic-patro/domain/calendar/patro-day-state";

export type { PatroDayFetchState, PatroDisplayContext };

/**
 * Display context for a day that is presented as a Gregorian date, in the given UI language.
 *
 * For callers that already hold a civil `date_ad` from the backend and want it
 * rendered the same way. It says nothing about how the day was addressed —
 * that is `inputEra`'s job.
 */
export function adDisplayContext(language: Language): PatroDisplayContext {
  return { era: "ad", language };
}

function toPositiveInt(raw: unknown): number | undefined {
  if (raw == null || raw === "") return undefined;
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n)) return undefined;
  const t = Math.trunc(n);
  return t >= 1 ? t : undefined;
}

/** URL `language` if valid, otherwise the UI language — never derived from the era. */
function parseLanguage(raw: unknown, fallbackLanguage: Language): Language {
  if (raw === "en" || raw === "ne") return raw;
  return fallbackLanguage;
}

function parseDisplay(search: Record<string, unknown>, fallbackLanguage: Language): PatroDisplayContext {
  const era = isEra(search.era) ? search.era : eraForCalendar(getCalendarSystem());
  return {
    era,
    language: parseLanguage(search.language, fallbackLanguage),
  };
}

/** Days in a month of `era` (BC/BBS years count backwards, so only the 32-day cap applies there). */
function monthLength(era: string, year: number, month: number): number {
  if (era === "ad") return new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (era === "bs") return getBSMonthLength(year, month);
  return 32;
}

/** Read day identity + display context from router search (panchanga, graha day, …). */
export function parsePatroDayUrl(
  search: Record<string, unknown>,
  fallbackLanguage: Language = "ne",
  /** False on the panchanga page: with no date it opens on the place's today, never a remembered month. */
  remember = true,
): PatroDayFetchState {
  const display = parseDisplay(search, fallbackLanguage);
  // Julian day is resolved server-side only — never read `jd` from the router URL.

  const year = toPositiveInt(search.year);
  // Month 13 or day 40 used to roll over into another month; a month that does not exist is ignored.
  const rawMonth = toPositiveInt(search.month);
  const month = rawMonth != null && rawMonth <= 12 ? rawMonth : undefined;
  const day = toPositiveInt(search.day);
  const inputEra = isEra(search.inputEra) ? search.inputEra : isEra(search.era) ? search.era : display.era;
  // A day the month does not have (40, 31 Feb) is ignored like a bad month, not moved to another date.
  if (year != null && month != null && day != null && day <= monthLength(inputEra, year, month)) {
    return { kind: "input", inputEra, year, month, day, display };
  }

  // `date=YYYY-MM-DD` (AD): the daily Facebook posts and their og-preview image link a day this way.
  const iso = typeof search.date === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(search.date) : null;
  const [isoYear, isoMonth, isoDay] = iso ? [Number(iso[1]), Number(iso[2]), Number(iso[3])] : [0, 0, 0];
  if (year == null && iso && isoMonth >= 1 && isoMonth <= 12 && isoDay >= 1 && isoDay <= monthLength("ad", isoYear, isoMonth)) {
    return { kind: "input", inputEra: "ad", year: isoYear, month: isoMonth, day: isoDay, display };
  }

  if (year != null && month != null) {
    const inputEra = isEra(search.inputEra)
      ? search.inputEra
      : isEra(search.era)
        ? search.era
        : display.era;
    let defaultDay = 1;
    if (inputEra === "bs" || inputEra === "bbs") {
      const cur = adToBS(new Date());
      if (cur.year === year && cur.month === month) defaultDay = cur.day;
    } else if (inputEra === "ad") {
      const now = new Date();
      if (now.getFullYear() === year && now.getMonth() + 1 === month) {
        defaultDay = now.getDate();
      }
    }
    return { kind: "input", inputEra, year, month, day: defaultDay, display };
  }

  return (remember ? rememberedDayState(display) : null) ?? { kind: "today", display };
}

/**
 * A day page opened with no date (a nav link) follows the month the reader last
 * browsed to elsewhere — home on BS 2085 Kartik opens panchanga on 2085 Kartik,
 * on today's day number. Null when nothing was browsed or it is this month.
 */
function rememberedDayState(display: PatroDisplayContext): PatroDayFetchState | null {
  const era = display.era === "ad" ? "ad" : display.era === "bs" ? "bs" : null;
  if (!era) return null;
  const last = rememberedMonth(era);
  if (!last) return null;
  const now = new Date();
  const today = era === "bs" ? adToBS(now) : { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  if (today.year === last.year && today.month === last.month) return null;
  const length = era === "bs" ? getBSMonthLength(last.year, last.month) : new Date(Date.UTC(last.year, last.month, 0)).getUTCDate();
  return { kind: "input", inputEra: era, year: last.year, month: last.month, day: Math.min(today.day, length), display };
}

/** Civil `date_ad` from the backend — parse with inputEra=ad/bc, never as a BS path key. */
export function patroDayFetchFromApiDateAd(
  dateAd: string,
  display: PatroDisplayContext,
): PatroDayFetchState {
  const { year, month, day } = parseCivilIso(dateAd);
  if (year < 1) {
    return {
      kind: "input",
      inputEra: "bc",
      year: 1 - year,
      month,
      day,
      display,
    };
  }
  return {
    kind: "input",
    inputEra: "ad",
    year,
    month,
    day,
    display,
  };
}

/** Vikram parts returned by the backend (picker / month grid). */
export function patroDayFetchFromApiBsParts(
  parts: { year: number; month: number; day: number },
  display: PatroDisplayContext,
): PatroDayFetchState {
  return patroDayFetchFromBrowseGridParts(parts, display);
}

/** Home / month grid — address the day in the browsed Vikram era (BS or BBS). */
export function patroDayFetchFromBrowseGridParts(
  parts: { year: number; month: number; day: number },
  display: PatroDisplayContext,
): PatroDayFetchState {
  const inputEra: Era = display.era === "bbs" ? "bbs" : "bs";
  return {
    kind: "input",
    inputEra,
    year: parts.year,
    month: parts.month,
    day: parts.day,
    display,
  };
}

/** Minimal day payload from panchanga resolve — avoids importing `api.ts` here. */
export type ResolvedPatroDayFields = {
  date_ad?: string;
  date_parts?: {
    vikram?: { era?: Era; year: number; month: number; day: number };
    gregorian?: { era: Era; year: number; month: number; day: number };
  };
  bs_date?: { year: number; month: number; day: number };
};

/** After the API resolves a day, mirror shareable y/m/d keys — not `jd`. */
export function patroDayFetchFromResolvedPanchanga(
  display: PatroDisplayContext,
  resolved: ResolvedPatroDayFields,
): PatroDayFetchState | null {
  const v = resolved.date_parts?.vikram;
  const g = resolved.date_parts?.gregorian;

  if (display.era === "bs" || display.era === "bbs") {
    if (v?.year && v.month && v.day) {
      const inputEra: Era =
        v.era === "bbs" || v.era === "bs" ? v.era : display.era === "bbs" ? "bbs" : "bs";
      const resolvedDisplay: PatroDisplayContext = {
        era: inputEra,
        // Keep the UI language the user chose (e.g. en on a BS day).
        language: display.language,
      };
      return {
        kind: "input",
        inputEra,
        year: v.year,
        month: v.month,
        day: v.day,
        display: resolvedDisplay,
      };
    }
    if (resolved.bs_date?.year && resolved.bs_date.month && resolved.bs_date.day) {
      return patroDayFetchFromBrowseGridParts(resolved.bs_date, display);
    }
  }

  if (display.era === "bc" && g?.year && g.month && g.day) {
    return {
      kind: "input",
      inputEra: "bc",
      year: g.year,
      month: g.month,
      day: g.day,
      display,
    };
  }

  if (resolved.date_ad) {
    return patroDayFetchFromApiDateAd(resolved.date_ad, display);
  }

  return null;
}

export type PatroBrowseCalendarParts = {
  year: number;
  month: number;
  day: number;
};

/**
 * BS↔BBS (or AD↔BC) toggle: re-address the same calendar y/m/d in the target
 * era via `inputEra`, not `jd` + display `era` (JD + `era=bbs` still resolves
 * as modern Vikram on the API).
 */
export function patroDayFetchWithBrowseEraToggle(
  state: PatroDayFetchState,
  nextEra: Era,
  parts?: PatroBrowseCalendarParts | null,
): PatroDayFetchState {
  if (parts?.year && parts.month && parts.day) {
    if (nextEra === "bs" || nextEra === "bbs" || nextEra === "ad" || nextEra === "bc") {
      const display: PatroDisplayContext = {
        era: nextEra,
        language: state.display.language,
      };
      return {
        kind: "input",
        inputEra: nextEra,
        year: parts.year,
        month: parts.month,
        day: parts.day,
        display,
      };
    }
  }
  return patroDayFetchWithDisplayEra(state, nextEra);
}

/** Same day identity (JD or y/m/d) with a new display era — for BS↔BBS / AD↔BC toggles. */
export function patroDayFetchWithDisplayEra(
  state: PatroDayFetchState,
  nextEra: Era,
): PatroDayFetchState {
  const display: PatroDisplayContext = {
    era: nextEra,
    language: state.display.language,
  };
  if (state.kind === "jd" || state.kind === "today") {
    return { ...state, display };
  }
  if (state.kind === "input") {
    let inputEra = state.inputEra;
    if (state.inputEra === "bs" && nextEra === "bbs") inputEra = "bbs";
    else if (state.inputEra === "bbs" && nextEra === "bs") inputEra = "bs";
    else if (state.inputEra === "ad" && nextEra === "bc") inputEra = "bc";
    else if (state.inputEra === "bc" && nextEra === "ad") inputEra = "ad";
    return { ...state, inputEra, display };
  }
  return state;
}

/**
 * The same civil day, named in the other calendar's parts (offline tables).
 * Null for BBS/BC days and dates outside the table — there is no local answer.
 */
export function convertCivilParts(
  fromEra: Era,
  parts: PatroBrowseCalendarParts,
  target: "bs" | "ad",
): PatroBrowseCalendarParts | null {
  if (fromEra === target) return { year: parts.year, month: parts.month, day: parts.day };
  if (fromEra === "bs" && target === "ad") {
    const ad = bsToAdOrNull(parts.year, parts.month, parts.day);
    return ad ? parseCivilIso(civilIsoFromDate(ad)) : null;
  }
  if (fromEra === "ad" && target === "bs") {
    const date = new Date(parts.year, parts.month - 1, parts.day, 12);
    if (date.getFullYear() !== parts.year) return null;
    const bs = adToBS(date);
    // `adToBS` clamps dates before the table; make sure it round-trips.
    const back = bsToAdOrNull(bs.year, bs.month, bs.day);
    if (!back || civilIsoFromDate(back) !== civilIsoFromDate(date)) return null;
    return { year: bs.year, month: bs.month, day: bs.day };
  }
  return null;
}

/**
 * Calendar-system switch on a day page: keep the same civil date, re-addressed in
 * the new calendar's era. The language is untouched. BBS/BC days (no local answer)
 * fall back to today, like the month browse does.
 */
export function patroDayFetchForCalendar(
  state: PatroDayFetchState,
  calendar: CalendarSystem,
): PatroDayFetchState {
  if (calendarForEra(state.display.era) === calendar) return state;
  const era = eraForCalendar(calendar);
  const display: PatroDisplayContext = { era, language: state.display.language };
  if (state.kind !== "input") return { ...state, display };
  const parts = convertCivilParts(state.inputEra, state, era);
  if (!parts) return { kind: "today", display };
  return { kind: "input", inputEra: era, ...parts, display };
}

/** Mirror active UI language into day-browse URL (language toggle). */
export function patroDayFetchWithUiLanguage(
  state: PatroDayFetchState,
  language: Language,
): PatroDayFetchState {
  if (state.display.language === language) return state;
  return { ...state, display: { ...state.display, language } };
}

export function patroDayFetchStatesEqual(
  a: PatroDayFetchState,
  b: PatroDayFetchState,
): boolean {
  if (a.display.era !== b.display.era || a.display.language !== b.display.language) {
    return false;
  }
  if (a.kind !== b.kind) return false;
  if (a.kind === "today" && b.kind === "today") return true;
  if (a.kind === "jd" && b.kind === "jd") return a.jd === b.jd;
  if (a.kind === "input" && b.kind === "input") {
    return (
      a.inputEra === b.inputEra &&
      a.year === b.year &&
      a.month === b.month &&
      a.day === b.day
    );
  }
  return false;
}

export function buildPatroDayPageSearch(
  state: PatroDayFetchState,
  extra?: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {
    ...extra,
    era: state.display.era,
    language: state.display.language,
  };
  if (state.kind === "input") {
    out.inputEra = state.inputEra;
    out.year = state.year;
    out.month = state.month;
    out.day = state.day;
    return out;
  }
  return out;
}

export function patroDayQueryCacheKey(state: PatroDayFetchState): string {
  if (state.kind === "jd") return `jd:${state.jd}`;
  if (state.kind === "input") {
    return `in:${state.inputEra}:${state.year}-${state.month}-${state.day}`;
  }
  return "today";
}

export function buildPatroDayApiQuery(
  state: PatroDayFetchState,
  extra?: Record<string, string | number | undefined>,
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("era", state.display.era);
  params.set("language", state.display.language);
  if (state.kind === "input") {
    params.set("inputEra", state.inputEra);
    params.set("year", String(state.year));
    params.set("month", String(state.month));
    params.set("day", String(state.day));
  }
  for (const [key, value] of Object.entries(extra ?? {})) {
    if (value != null && value !== "") params.set(key, String(value));
  }
  return params;
}
