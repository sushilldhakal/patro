import { useState } from "react";
import { useQueries } from "@tanstack/react-query";
import type { PanchangaDay } from "@vedic-patro/api-client";
import { addDaysCivilIso } from "@vedic-patro/domain/calendar/patro-day";
import { minutesSinceMidnightInTimezone } from "@vedic-patro/domain/calendar/zoned-time";
import { useForegroundInterval } from "@vedic-patro/features/common";
import { fetchCivilTimeline, fetchPanchanga, locationCacheKey, PANCHANGA_CACHE_VERSION, panchangaKeys, type LocationParams } from "@/lib/api";
import type { StripDay } from "@vedic-patro/ui/kit/panchanga";

/** How many Vedic days (sunrise to sunrise) the strip shows. */
const STRIP_DAYS = 3;

/**
 * The strip's days, each fetched like the page's own day (same cache). It starts at the Vedic day
 * the chosen time is in: before sunrise (01:25 on Thursday) that is the previous date's day
 * (Wednesday), after sunrise the date itself; never a day before that.
 */
export function useStripDays(dateAd: string, params: LocationParams, browsed: PanchangaDay | undefined, beforeSunrise: boolean, civil = false): StripDay[] {
  // Calendar Day runs midnight to midnight, so it starts on the date itself.
  const start = beforeSunrise && !civil ? addDaysCivilIso(dateAd, -1) : dateAd;
  const dates = Array.from({ length: STRIP_DAYS }, (_, i) => addDaysCivilIso(start, i));
  const queries = useQueries({
    queries: dates.map((d) => ({
      queryKey: panchangaKeys.day(d, "ad", params),
      queryFn: () => fetchPanchanga(d, "ad", params),
      enabled: d !== dateAd || !browsed,
      staleTime: 30 * 60_000,
    })),
  });
  const civilQueries = useQueries({
    queries: dates.map((d) => ({
      queryKey: ["panchanga", "strip-civil", PANCHANGA_CACHE_VERSION, d, locationCacheKey(params)] as const,
      queryFn: () => fetchCivilTimeline(d, "ad", params),
      enabled: civil,
      staleTime: 30 * 60_000,
    })),
  });
  return dates.map((d, i) => ({ dateAd: d, p: d === dateAd ? (browsed ?? queries[i]?.data) : queries[i]?.data, civil: civil ? civilQueries[i]?.data : undefined }));
}

/** The place's clock in minutes after midnight, moving every half minute while its today is shown. */
export function useNowMinutes(timeZone: string, todayAd: string): number {
  const [now, setNow] = useState(() => new Date());
  useForegroundInterval(() => setNow(new Date()), 30_000, Boolean(todayAd));
  return minutesSinceMidnightInTimezone(now, timeZone);
}
