// The printable patro month (`/nepal/patro/{y}/{m}`, `patro::presentation::patro_month`): the lite month grid laid out
// as a patro page, under the header `build_calendar_header` makes from the month's middle day.
import { bsMonth, civilFromJdn, isoFromJdn } from "../../astronomy/lunar-month";
import type { Sky } from "../../astronomy/sky";
import type { NsDate, PanchangaDayDetail, ResponseLocation } from "../../api-types";
import type { SkyMonthPayload, SkyMonthRow } from "../../astronomy/sky-month";
import { buildDay, locationBlock, type DayInput } from "./day";
import { BS_MONTH_NAMES, BS_MONTH_NAMES_NE } from "./tables.generated";

/** `build_calendar_header`'s block. */
export interface PatroCalendarHeader {
  bikram_sambat: string;
  bikram_sambat_month: string;
  bikram_sambat_month_ne: string;
  gregorian: string;
  gregorian_range: { start: string; end: string };
  lunar_month: string | null;
  lunar_month_full: string | null;
  lunar_month_is_adhik: boolean;
  lunar_month_type: string | null;
  shaka_sambat: string;
  samvatsara: PanchangaDayDetail["samvatsara"];
  nepal_sambat: string;
  nepal_sambat_detail: NsDate | null;
  location: ResponseLocation;
}

/** What `patroMonth` reads of a month grid (lite or full, BS or Gregorian). */
type PatroGrid = Pick<SkyMonthPayload, "month_name" | "lunar_month_is_adhik" | "lunar_month" | "lunar_month_full" | "month_length" | "month_start_ad" | "location"> & {
  calendar: Pick<SkyMonthRow, "day" | "date_ad" | "weekday_en" | "weekday" | "tithi" | "tithi_ne" | "nakshatra" | "sunrise" | "sunset" | "festivals">[];
};

export interface PatroMonthDay {
  bs_day: number;
  ad_date: string;
  weekday?: string;
  weekday_ne: string;
  tithi: string;
  tithi_ne?: string;
  nakshatra?: string;
  sunrise?: string;
  sunset?: string;
  festival: string | null;
  festivals: string[];
}

/** `/nepal/patro/{y}/{m}`. */
export interface PatroMonthPayload {
  bs_year: number;
  bs_month: string;
  bs_month_index: number;
  month_info: { adhik_maas: boolean; lunar_month: string | null; lunar_month_full: string | null; days_in_month: number; month_start_ad: string };
  header: { shaka: string | null; nepal_sambat: string; bikram_sambat: string; ad_month: string; lunar_month: string | null };
  location: ResponseLocation;
  days: PatroMonthDay[];
  meta: { format: "patro_month"; engine_version: string; view: "printable_grid" };
}

const AD_MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** `build_calendar_header(bs_year, bs_month, location)`; null when the middle day cannot be made here. */
export function calendarHeader(sky: Sky, bsYear: number, bsMonthNumber: number, place: Omit<DayInput, "year" | "month" | "day">): PatroCalendarHeader | null {
  const span = bsMonth(bsYear, bsMonthNumber);
  if (!span) return null;
  const mid = civilFromJdn(span.first + Math.min(span.length, 15) - 1);
  const raw = buildDay(sky, { ...place, year: mid.year, month: mid.month, day: mid.day });
  if (!raw) return null;
  const lunar = raw.lunar_month ?? {};
  const ns = raw.ns_date ?? null;
  let nsLabel = typeof ns?.year === "number" ? String(ns.year) : "";
  if (typeof ns?.paksha_ne === "string" && ns.paksha_ne) nsLabel = `${nsLabel} (${ns.paksha_ne})`;
  const start = civilFromJdn(span.first);
  return {
    bikram_sambat: String(bsYear),
    bikram_sambat_month: BS_MONTH_NAMES[bsMonthNumber - 1]!,
    bikram_sambat_month_ne: BS_MONTH_NAMES_NE[bsMonthNumber - 1]!,
    gregorian: `${AD_MONTH_NAMES[start.month - 1]} ${start.year}`,
    gregorian_range: { start: isoFromJdn(span.first), end: isoFromJdn(span.first + span.length - 1) },
    lunar_month: lunar.name ?? null,
    lunar_month_full: lunar.full_name ?? null,
    lunar_month_is_adhik: lunar.is_adhik ?? false,
    lunar_month_type: lunar.type ?? null,
    shaka_sambat: String(start.month >= 4 ? start.year - 78 : start.year - 79),
    samvatsara: raw.samvatsara ?? null,
    nepal_sambat: nsLabel,
    nepal_sambat_detail: ns,
    location: locationBlock({ year: 0, month: 0, day: 0, ...place }),
  };
}

const empty = (v: string | null | undefined) => v === null || v === undefined || v === "";

/** `to_patro_month` over the lite month grid and the header. */
export function patroMonth(bsYear: number, bsMonthNumber: number, month: PatroGrid, header: PatroCalendarHeader): PatroMonthPayload {
  const days = (month.calendar ?? []).map((row): PatroMonthDay => {
    const names = Array.isArray(row.festivals) ? row.festivals : [];
    return {
      bs_day: row.day,
      ad_date: row.date_ad,
      weekday: row.weekday_en,
      weekday_ne: row.weekday,
      tithi: row.tithi,
      tithi_ne: row.tithi_ne,
      nakshatra: row.nakshatra,
      sunrise: row.sunrise,
      sunset: row.sunset,
      festival: names.length > 0 && !empty(names[0]) ? names[0]! : null,
      festivals: names,
    };
  });
  return {
    bs_year: bsYear,
    bs_month: month.month_name,
    bs_month_index: bsMonthNumber,
    month_info: {
      adhik_maas: month.lunar_month_is_adhik ?? false,
      lunar_month: month.lunar_month,
      lunar_month_full: month.lunar_month_full,
      days_in_month: month.month_length,
      month_start_ad: month.month_start_ad,
    },
    header: {
      shaka: empty(header.shaka_sambat) ? null : header.shaka_sambat,
      nepal_sambat: header.nepal_sambat,
      bikram_sambat: String(bsYear),
      ad_month: header.gregorian,
      lunar_month: month.lunar_month,
    },
    location: month.location,
    days,
    meta: { format: "patro_month", engine_version: "2.2.0", view: "printable_grid" },
  };
}
