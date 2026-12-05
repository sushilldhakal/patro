/**
 * Panchanga element page logic, shared by the website (`apps/web/src/pages/ElementPage.tsx`)
 * and the app (`apps/mobile/app/panchanga/element/[name].tsx`).
 *
 * A "span" element (tithi, nakshatra, …) is browsed by month and lists its
 * spans; a "table" element is browsed by day and shows that day's rows;
 * chandrabala/tarabala show the day's strength cards. Each app keeps the
 * browsed month/day where it likes and passes it in.
 */
import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  elementKeys,
  fetchElementDay,
  fetchElementSpans,
  fetchPanchanga,
  locationCacheKey,
  PANCHANGA_CACHE_VERSION,
  type PanchangaDay,
} from "@vedic-patro/api-client";
import { getChandraBalamCards, getTaraBalamCards, type BalamCardItem } from "@vedic-patro/read-models/panchanga/balam-cards";
import type { Era } from "@vedic-patro/domain/calendar/era";
import { ELEMENT_BY_ID } from "@vedic-patro/domain/panchanga/panchanga-elements";
import { getChandrabalamTable, getSunrise, getSunset, getTarabalaTable } from "@vedic-patro/read-models/panchanga/panchanga-format";
import type { PanchangaLocation } from "@vedic-patro/read-models/geography/panchanga-location";
import { defaultClockForTimezone } from "@vedic-patro/domain/panchanga/panchanga-mode";
import { parseHHMM } from "@vedic-patro/domain/panchanga/time-format";
import { formatRashiDisplay } from "@vedic-patro/domain/panchanga/rashi-i18n";
import { resolveTimeZone, todayAdStringInTimezone } from "@vedic-patro/domain/calendar/zoned-time";
import { addDaysCivilIso } from "@vedic-patro/domain/calendar/patro-day";
import { useCalendarSystem, useLocale } from "@vedic-patro/i18n/react";
import { keepPreviousOf, type PageStatus } from "../_shared";
import { balamBoard, elementTable, spanCards, spanNow, udayaSummary } from "./model";
import { useForegroundInterval } from "../common/app-foreground";

export * from "./model";

const HALF_HOUR = 1000 * 60 * 30;

export type ElementPageScope = {
  name: string | undefined;
  location: PanchangaLocation;
  /** The browsed month (span elements). */
  month: { era: Era; year: number; month: number };
  /** The browsed day (table elements). */
  day: {
    dateAd?: string;
    /** The day's panchanga when the app resolves the day itself (website); fetched here otherwise. */
    panchanga?: PanchangaDay;
    resolvedByApp?: boolean;
    isLoading?: boolean;
  };
  /** Minutes after the day's midnight to mark as "now" (past 1440 for the small hours of the next date): the daily page's own clock, so a browsed day still shows what is on at that time. */
  atMin?: number;
};

export function useElementPage({ name, location, month, day, atMin }: ElementPageScope) {
  const { t, lang, digits } = useLocale();
  const { calendar } = useCalendarSystem();
  const text = useMemo(() => ({ t, lang, calendar, digits: (v: string | number) => digits(v) }), [t, lang, calendar, digits]);
  const meta = name ? ELEMENT_BY_ID[name] : undefined;
  const isSpan = meta?.kind === "span";
  const balam: "chandrabala" | "tarabala" | undefined = name === "chandrabala" || name === "tarabala" ? name : undefined;
  const params = location.params;
  const dateAd = day.dateAd ?? "";

  const spanQuery = useQuery({
    queryKey: elementKeys.spans(name ?? "", month, params),
    queryFn: () => fetchElementSpans(name!, month, params),
    enabled: Boolean(meta && isSpan),
    staleTime: HALF_HOUR,
    placeholderData: keepPreviousOf(name ?? ""),
  });

  const panchangaQuery = useQuery({
    queryKey: ["panchanga", "day", PANCHANGA_CACHE_VERSION, dateAd, "ad", locationCacheKey(params)] as const,
    queryFn: () => fetchPanchanga(dateAd, "ad", params),
    enabled: Boolean(meta && balam && dateAd && !day.resolvedByApp),
    staleTime: HALF_HOUR,
    placeholderData: keepPreviousData,
  });
  const panchanga = day.resolvedByApp ? day.panchanga : panchangaQuery.data;

  const dayQuery = useQuery({
    queryKey: elementKeys.day(name ?? "", dateAd, params),
    queryFn: () => fetchElementDay(name!, dateAd, params),
    enabled: Boolean(meta && !isSpan && !balam && dateAd),
    staleTime: HALF_HOUR,
    placeholderData: keepPreviousOf(name ?? ""),
  });

  // "Today" and "now" are the place's, not the device's: a phone abroad browsing Kathmandu
  // still gets Kathmandu's clock. The API names the zone when the saved location does not.
  const apiZone = (dayQuery.data as { location?: { timezone?: unknown } } | undefined)?.location?.timezone ?? panchanga?.location?.timezone;
  const timeZone = resolveTimeZone(typeof apiZone === "string" ? apiZone : undefined, params.timezone);
  const todayAd = todayAdStringInTimezone(new Date(), timeZone);

  // Span pages mark the span the clock is in; a minute tick keeps it moving.
  const [spanTick, setSpanTick] = useState(0);
  useForegroundInterval(() => setSpanTick((n) => n + 1), 60_000, isSpan);
  const spans = useMemo(() => {
    void spanTick;
    return spanQuery.data ? spanCards(spanQuery.data.spans, text) : [];
  }, [spanQuery.data, text, spanTick]);
  const current = useMemo(() => spanNow(spans, text), [spans, text]);
  const udaya = useMemo(() => udayaSummary(spans, text), [spans, text]);
  // On today the boards follow the clock: which slot is on, and how long it has left.
  // Yesterday's board is live too: its night runs to this morning's sunrise, so at 01:30 the slot on
  // now is yesterday's; its clock is counted past midnight (25:30) the way the board counts its night.
  const yesterday = addDaysCivilIso(todayAd, -1);
  const live = Boolean(meta && !isSpan) && (dateAd === todayAd || dateAd === yesterday);
  const [tick, setTick] = useState(0);
  useForegroundInterval(() => setTick((n) => n + 1), 30_000, live);
  const nowMin = useMemo(() => {
    if (atMin != null) return atMin;
    if (!live) return undefined;
    void tick;
    const clock = parseHHMM(defaultClockForTimezone(timeZone));
    if (clock == null) return undefined;
    return dateAd === yesterday ? clock + 1440 : clock;
  }, [atMin, live, tick, timeZone, dateAd, yesterday]);

  const table = useMemo(
    () => (dayQuery.data ? elementTable(dayQuery.data.data, dayQuery.data.sunrise, name ?? "", text, nowMin, dayQuery.data.sunset) : undefined),
    [dayQuery.data, name, text, nowMin],
  );

  const balamView = useMemo(() => {
    if (!balam || !panchanga) return undefined;
    const isChandra = balam === "chandrabala";
    const cards = isChandra ? getChandraBalamCards(panchanga) : getTaraBalamCards(panchanga);
    const tbl = isChandra ? getChandrabalamTable(panchanga) : getTarabalaTable(panchanga);
    const pickName = (ne: string, en?: string) => (lang === "en" ? (en ?? ne) : ne);
    const moonLabel = isChandra ? formatRashiDisplay(tbl?.moon_label, tbl?.moon_label_en, lang) : pickName(tbl?.moon_label ?? "", tbl?.moon_label_en);
    const cardName = (card: BalamCardItem) =>
      (isChandra ? formatRashiDisplay(card.name, card.nameEn, lang) : undefined) ?? pickName(card.name, card.nameEn);
    const moonRef =
      tbl?.moon_label && moonLabel
        ? t(isChandra ? "element_page.moon_sign_sunrise" : "element_page.moon_nakshatra_sunrise", { label: moonLabel })
        : undefined;
    return {
      variant: balam as "chandrabala" | "tarabala",
      cards,
      cardName,
      moonRef,
      board: cards.length
        ? balamBoard(cards, balam, cardName, { sunrise: getSunrise(panchanga), sunset: getSunset(panchanga), nowMin, note: moonRef }, text)
        : undefined,
      empty: cards.length === 0 ? t("common.no_data") : undefined,
    };
  }, [balam, panchanga, lang, t, nowMin, text]);

  const statusOf = (loading: boolean, data: unknown): PageStatus => (data ? "ready" : loading ? "loading" : "error");
  const status: PageStatus = isSpan
    ? statusOf(spanQuery.isLoading, spanQuery.data)
    : balam
      ? statusOf(day.resolvedByApp ? Boolean(day.isLoading) : panchangaQuery.isLoading || !dateAd, panchanga)
      : statusOf(dayQuery.isLoading || !dateAd, dayQuery.data);

  return {
    /** Old slug: show this element instead. */
    redirectTo: name === "udaya-lagna" ? "lagna" : undefined,
    meta,
    kind: !meta ? undefined : isSpan ? ("span" as const) : balam ? ("balam" as const) : ("table" as const),
    copy: {
      title: meta ? t(`panchanga_elements.${meta.id}.title`) : t("element_page.unknown_element"),
      blurb: meta ? t(`panchanga_elements.${meta.id}.blurb`) : "",
      unknown: t("element_page.unknown_element"),
      backToDetails: t("element_page.back_to_details"),
      now: t("choghadiya.now"),
    },
    todayAd,
    /** Clock for the strength cards: now on today, none on other days. */
    clock: dateAd === todayAd ? defaultClockForTimezone(timeZone) : undefined,
    status,
    /** First load (for the website's route loader). */
    loading: Boolean(meta) && status === "loading",
    spans,
    /** Span elements: the span on now (when the browsed month holds the clock). */
    current,
    /** Tithi: the month's adhik and kshaya tithis, when it has any. */
    udaya,
    table,
    balam: balamView,
    /** The day's panchanga (the app's date nav reads it). */
    panchanga,
  };
}

export type ElementPage = ReturnType<typeof useElementPage>;
