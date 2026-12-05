/**
 * Market dates (NEPSE, NRB, gold and silver) in the reader's calendar: मंसिर १०, २०८३ when they read
 * Bikram Sambat, 26 November 2026 when they read AD.
 */
import { formatBsCivilIsoLong } from "@vedic-patro/domain/calendar/bs-calendar";
import { formatPatroCivilDayLabel } from "@vedic-patro/domain/calendar/patro-headline-subtitle";
import { useCallback } from "react";
import { useCalendarSystem, useLocale } from "@vedic-patro/i18n/react";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** `YYYY-MM-DD` → the day in the reader's calendar; anything else is shown as given. */
export function useMarketDate(): (iso: string) => string {
  const { lang, digits } = useLocale();
  const { calendar } = useCalendarSystem();
  // Stable while the language and calendar are, so lists of years of days are labelled once.
  return useCallback(
    (iso: string) => {
      if (!ISO_DAY.test(iso)) return digits(iso);
      return calendar === "bs" ? formatBsCivilIsoLong(iso, lang, digits) : formatPatroCivilDayLabel(iso, lang, digits);
    },
    [calendar, lang, digits],
  );
}

/** How many of `isoDays` (oldest first) fall in the last `days` calendar days up to the latest one. */
export function countSince(isoDays: string[], days: number): number {
  const last = isoDays.at(-1);
  if (!last || !Number.isFinite(days)) return isoDays.length;
  const from = new Date(Date.parse(`${last}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);
  return isoDays.filter((d) => d >= from).length;
}
