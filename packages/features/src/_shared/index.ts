/**
 * Pieces several page hooks share. Not a page: `check:shared` skips folders
 * that start with `_`.
 */
import { useQuery, type QueryKey, type UseQueryResult } from "@tanstack/react-query";
import type { LocationParams } from "@vedic-patro/api-client";
import type { Era } from "@vedic-patro/domain/calendar/era";
import { useCalculationSystem, useLocale } from "@vedic-patro/i18n/react";
import { getAyanamshaModeInfo } from "@vedic-patro/domain/astronomy/ayanamsha";
import { bilingualText } from "@vedic-patro/domain/locale";

/** How long a year of patro data stays fresh — the same on every year page, in both apps. */
export const YEAR_DATA_STALE_TIME = 1000 * 60 * 60;

/** Where a year page is looking: which year, in which era, for which place. */
export type YearScope = { year: number; era: Era; location?: LocationParams };

/**
 * The query every year-browsed page uses: the era always goes to the API (a
 * page that dropped it fetched BS 2026 when the reader chose AD 2026), the
 * previous year stays on screen while the next loads, one cache lifetime.
 */
/**
 * Keeps the last data on screen while the next loads, as long as it is the same subject: a page whose tabs
 * change the subject (solar / lunar, tithi / yoga) must not show one under the other's name.
 */
export function keepPreviousOf<T>(subject: string) {
  return (previous: T | undefined, query?: { queryKey: QueryKey }): T | undefined =>
    query?.queryKey.includes(subject) ? previous : undefined;
}

export function useYearData<T>(
  scope: YearScope,
  config: {
    queryKey: (year: number, location?: LocationParams, era?: Era) => QueryKey;
    queryFn: (year: number, location?: LocationParams, era?: Era) => Promise<T>;
    enabled?: boolean;
    /** The part of the key that names the subject, when the page's tabs change it. */
    subject?: string;
  },
): UseQueryResult<T> {
  const subject = config.subject;
  return useQuery<T>({
    queryKey: config.queryKey(scope.year, scope.location, scope.era),
    queryFn: () => config.queryFn(scope.year, scope.location, scope.era),
    enabled: config.enabled ?? true,
    staleTime: YEAR_DATA_STALE_TIME,
    // Keep the last year on screen while the next loads; with a subject, only while the subject is the same.
    placeholderData: (previous, previousQuery) => (!subject || previousQuery?.queryKey.includes(subject) ? previous : undefined),
  });
}

export type PageStatus = "loading" | "error" | "ready";

/** One status for a page from its query: loading only until the first data, then the data stays. */
export function statusOf<T>(query: { isLoading: boolean; isError: boolean; data?: T }): PageStatus {
  if (query.data !== undefined) return "ready";
  if (query.isError) return "error";
  return "loading";
}

/**
 * "Drik (modern)" / "Surya Siddhanta", and under drik a non-Lahiri ayanamsha
 * ("Drik · KP"): the calculation the reader chose on Account, named on every page
 * whose days or times it computed. Reading it here also re-renders the page when
 * the choice changes, so its query keys (which read the calculation) refetch.
 */
export function useCalculationBasisLabel(): string {
  const { t, lang } = useLocale();
  const { system, ayanamsha, key } = useCalculationSystem();
  if (system === "surya_siddhanta") return t("calculation_system.surya_siddhanta");
  if (key === "drik") return t("calculation_system.drik");
  const info = getAyanamshaModeInfo(ayanamsha);
  return `${t("calculation_system.drik")} · ${bilingualText(lang, info.labelNe, info.label)}`;
}
