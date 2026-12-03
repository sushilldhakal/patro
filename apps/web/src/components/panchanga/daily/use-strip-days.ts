import { useState } from "react";
import { useQueries } from "@tanstack/react-query";
import type { LocationParams, PanchangaDay } from "@vedic-patro/api-client";
import { addDaysCivilIso } from "@vedic-patro/domain/calendar/patro-day";
import { minutesSinceMidnightInTimezone } from "@vedic-patro/domain/calendar/zoned-time";
import { useForegroundInterval } from "@vedic-patro/features/common";
import type { StripDay } from "@vedic-patro/read-models/panchanga/day-strip";
import { fetchPanchangaDay, panchangaKeys } from "@/lib/api";
import type { PatroDisplayContext } from "@/lib/patro-day-url";

/** How many Vedic days (sunrise to sunrise) the strip shows. */
const STRIP_DAYS = 3;

/**
 * The strip's days, each fetched like the page's own day. It starts at the Vedic day the chosen time
 * is in: before sunrise that is the previous date's day, after sunrise the date itself.
 */
export function useStripDays(dateAd: string, display: PatroDisplayContext, params: LocationParams, browsed: PanchangaDay | undefined, beforeSunrise: boolean): StripDay[] {
  const start = beforeSunrise ? addDaysCivilIso(dateAd, -1) : dateAd;
  const dates = dateAd ? Array.from({ length: STRIP_DAYS }, (_, i) => addDaysCivilIso(start, i)) : [];
  const queries = useQueries({
    queries: dates.map((d) => {
      const [year, month, day] = d.split("-").map(Number) as [number, number, number];
      const state = { kind: "input" as const, inputEra: "ad" as const, year, month, day, display };
      return {
        queryKey: panchangaKeys.daySelection(state, params),
        queryFn: () => fetchPanchangaDay(state, params),
        enabled: d !== dateAd || !browsed,
        staleTime: 30 * 60_000,
      };
    }),
  });
  return dates.map((d, i) => ({ dateAd: d, p: d === dateAd ? (browsed ?? queries[i]?.data) : queries[i]?.data }));
}

/** The place's clock in minutes after midnight, moving every half minute. */
export function useNowMinutes(timeZone: string): number {
  const [now, setNow] = useState(() => new Date());
  useForegroundInterval(() => setNow(new Date()), 30_000);
  return minutesSinceMidnightInTimezone(now, timeZone);
}

