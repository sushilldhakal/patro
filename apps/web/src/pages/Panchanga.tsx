import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, getRouteApi } from "@tanstack/react-router";
import { CalendarRange } from "lucide-react";
import { usePanchangaPage } from "@vedic-patro/features/panchanga";
import { fetchPanchangaCivilDay, fetchPanchangaDay, panchangaKeys } from "@/lib/api";
import { civilAnchorFromPanchangaDay, civilPartsFromPickerDate } from "@vedic-patro/domain/calendar/patro-day";
import { isGregorianEraBrowse } from "@vedic-patro/domain/calendar/patro-month-labels";
import { fetchEphemerisPanchangaDay } from "@/lib/ephemeris-adapters";
import { PatroDayTimeNav } from "@/components/patro-date";
import { useCalendarEra } from "@/hooks/use-calendar-era";
import { usePatroPanchangaUrlBrowse } from "@/hooks/use-patro-url-browse";
import { DayTimeline, GhatiClock, PanchangaDayStrip } from "@vedic-patro/ui/kit/panchanga";
import { useIsDarkTheme } from "@/components/auth/useIsDarkTheme";
import { parseHHMM } from "@vedic-patro/domain/panchanga/time-format";
import { getSunrise } from "@vedic-patro/read-models/panchanga/panchanga-format";
import { useLocale } from "@/i18n/locale";
import { useNowMinutes, useStripDays } from "@/components/panchanga/daily/use-strip-days";
import {
  AngaCard,
  DayElementBoard,
  MuhurtaTimeline,
  NivasShoolCard,
  PadaCard,
  RituCard,
  SunMoonCard,
} from "@/components/panchanga/daily/DailyCards";
import { PanchangaWheel } from "@/components/panchanga/PanchangaWheel";
import { SeoContentSection } from "@/components/seo/SeoContentSection";
import { cn } from "@vedic-patro/design-tokens/cn";
import { panchangaPageClasses } from "@vedic-patro/design-tokens/classes/panchanga-page-classes";
import { GocharPromoCard, PlanetEventsPanel, SunriseD1ChartPanel } from "@vedic-patro/ui/kit/panchanga";
import { D1Chart } from "@/components/kundali/D1Chart";
import { GrahaStatusBadges, GrahaStatusLegend } from "@/components/graha/GrahaStatusBadges";
import { RelatedPageLinks } from "@/components/related/RelatedPageLinks";
import { usePanchangaLocation } from "@/components/panchanga/use-panchanga-location";
import { currentPatroYearRangeLinkSearch, patroRouteLinkSearch, searchToLocation } from "@/lib/url-state";
import { DinVisheshSection } from "@vedic-patro/ui/kit/panchanga";
import { useRouteLoading } from "@/lib/route-loading";
import { buildPatroBrowseYearOptions, pickAdDate, pickBrowseVikramDate } from "@/lib/patro-date-options";
import type { Era } from "@vedic-patro/domain/calendar/era";

/** Panchanga scrubs date/time in-place; never block the whole page with the route overlay. */
const PANCHANGA_ROUTE_LOADING = false;

const routeApi = getRouteApi("/panchanga");

type PanchangaTab = "today" | "times" | "gochar";
/** The page's three tabs: the day's panchanga, its times (muhurta and hora), and the sky (gochar). */
const PANCHANGA_TABS: [PanchangaTab, string][] = [
  ["today", "ui.panchanga.tab_today"],
  ["times", "ui.panchanga.tab_times"],
  ["gochar", "ui.panchanga.tab_gochar"],
];

/** Daily panchanga — the website's drawing of `usePanchangaPage` (@vedic-patro/features). */
export function Panchanga() {
  const langEra = useCalendarEra();
  const search = routeApi.useSearch();
  const navigate = routeApi.useNavigate();

  const { location, setLocation } = usePanchangaLocation(searchToLocation(search));
  const dayBrowse = usePatroPanchangaUrlBrowse(search, navigate, location, setLocation);
  const { dayState, date, setDate, syncPickerFromDateAd, syncResolvedPatroDay, clock, setClock, setDisplayEra } = dayBrowse;
  const browseEra = dayState.display.era;
  const atTimeClock = clock.split(":").length >= 3 ? clock : `${clock}:00`;

  const page = usePanchangaPage({
    location,
    date,
    clock,
    setClock,
    openedWithTime: Boolean(search.time),
    sources: {
      udaya: {
        queryKey: panchangaKeys.daySelection(dayState, location.params),
        queryFn: () => fetchPanchangaDay(dayState, location.params),
      },
      atTime: ({ wheel }) => ({
        queryKey: panchangaKeys.atTimeDay(dayState, atTimeClock, location.params),
        queryFn: () => fetchEphemerisPanchangaDay(dayState, atTimeClock, location.params, { resolvedJdUt: wheel?.jd_ut ?? undefined }),
        enabled: wheel != null && (dayState.kind === "input" || (wheel.jd_ut != null && wheel.date_parts?.gregorian?.era !== "bc")),
      }),
      midnight: (civilDateAd) => ({
        queryKey: panchangaKeys.civilDay(civilDateAd, dayState.display, location.params),
        queryFn: () => fetchPanchangaCivilDay(civilDateAd, dayState.display, location.params),
      }),
      civilEra: browseEra,
    },
  });
  const isDark = useIsDarkTheme() ?? false;
  const { wheelData, data, angaData, bs, showWheelSkeleton } = page;
  const { t } = useLocale();
  const [tab, setTab] = useState<PanchangaTab>("today");

  // The strip runs sunrise to sunrise, day after day; the muhurta and hora tabs follow the same days.
  // Before sunrise the chosen time is still the previous date's Vedic day (01:00 on Thursday is Wednesday's).
  const clockMin = parseHHMM(clock);
  const riseMin = wheelData ? parseHHMM(getSunrise(wheelData)) : null;
  const beforeSunrise = data?.before_sunrise_of_civil_day ?? (clockMin != null && riseMin != null && clockMin < riseMin);
  const civilAd = page.civilAnchor || wheelData?.date_ad || "";
  const stripDays = useStripDays(civilAd, dayState.display, location.params, wheelData, beforeSunrise);
  const nowMin = useNowMinutes(page.timeZone);
  const vedicDay = stripDays[0] ?? { dateAd: civilAd, p: wheelData };
  const vedicDayP = beforeSunrise ? vedicDay.p : undefined;
  const dayP = data ?? wheelData;
  // The boards mark the slot the page's clock is in (past midnight, on the Vedic day of the date before).
  const boardMin = clockMin != null ? clockMin + (vedicDay.dateAd < civilAd ? 1440 : 0) : undefined;

  /* The resolved day drives the picker and the URL — but not while
     keepPreviousData still shows the day being left (that undid the jump). */
  const udayaPlaceholder = page.wheelIsPlaceholder;
  useEffect(() => {
    if (!wheelData || udayaPlaceholder) return;
    const ad = civilAnchorFromPanchangaDay(wheelData);
    if (ad) syncPickerFromDateAd(ad);
    syncResolvedPatroDay({
      date_ad: wheelData.date_ad,
      date_parts: wheelData.date_parts,
      bs_date:
        wheelData.bs_date && typeof wheelData.bs_date === "object"
          ? { year: wheelData.bs_date.year, month: wheelData.bs_date.month, day: wheelData.bs_date.day }
          : undefined,
    });
  }, [wheelData, udayaPlaceholder, syncPickerFromDateAd, syncResolvedPatroDay]);

  const pickerYearOptions = useMemo(() => buildPatroBrowseYearOptions(browseEra), [browseEra]);
  const isGregorianBrowse = isGregorianEraBrowse(browseEra);
  const civilParts = civilPartsFromPickerDate(date);
  const pickerYear = isGregorianBrowse ? civilParts.year : bs.year;
  const pickerMonth = isGregorianBrowse ? civilParts.month : bs.month;
  const pickerDay = isGregorianBrowse ? civilParts.day : bs.day;

  const handleCalendarCommit = useCallback(
    (nextEra: Era, y: number, m: number, d: number, nextClock: string) => {
      const dateChanged = nextEra !== browseEra || y !== pickerYear || m !== pickerMonth || d !== pickerDay;
      page.commitClock(nextClock, dateChanged);
      if (nextEra !== browseEra) {
        setDisplayEra(nextEra, { year: y, month: m, day: d });
        return;
      }
      if (isGregorianEraBrowse(nextEra)) {
        pickAdDate(setDate, y, m, d);
        return;
      }
      pickBrowseVikramDate(setDate, nextEra, y, m, d, location.params);
    },
    [page, setDate, setDisplayEra, browseEra, location.params, pickerYear, pickerMonth, pickerDay],
  );

  useRouteLoading(PANCHANGA_ROUTE_LOADING);

  return (
    <div className={cn(panchangaPageClasses.page.shell, "px-4 max-md:px-4 max-md:pb-16 max-md:pt-0")}>
      
      <div className={cn(panchangaPageClasses.page.grid, "grid grid-cols-1 items-start max-md:pt-3 ")}>
        <div className={cn("flex flex-col", panchangaPageClasses.page.mainColumn)}>
          {/* Page-level day-boundary tab: drives the WHOLE page, not just the
              chart. दिन-रात re-reads the moving angas at midnight; date sections
              stay tied to the calendar date. Rides in the header toolbar row
              alongside the location picker — same single-row layout as home. */}
          <PatroDayTimeNav
            era={browseEra}
            date={date}
            vikram={wheelData?.date_parts?.vikram}
            civilDateAd={page.civilAnchor || wheelData?.date_ad}
            gregorian={wheelData?.date_parts?.gregorian}
            onDateChange={setDate}
            onEraChange={setDisplayEra}
            todayAd={page.todayAd}
            clock={clock}
            onClockChange={page.changeClock}
            tabs={PANCHANGA_TABS.map(([key, labelKey]) => ({
              key,
              label: t(labelKey),
              active: tab === key,
              onPress: () => setTab(key),
            }))}
            location={location}
            onLocationChange={setLocation}
          />

          {tab === "today" ? (
            <>
              <PanchangaDayStrip days={stripDays} browsedAd={civilAd} todayAd={page.todayAd} nowMin={nowMin} isDark={isDark} />
              {/* The अहोरात्र / दिन-रात switch, then the day's cards under the chart. */}
              {wheelData || showWheelSkeleton ? (
                <DayTimeline
                  noChart
                  only="toggle"
                  p={wheelData}
                  loading={showWheelSkeleton}
                  dateAd={page.civilAnchor}
                  isToday={page.isToday}
                  timezone={page.timeZone}
                  mode={page.dayCycleMode}
                  onModeChange={page.setDayCycleMode}
                  civil={page.civilTimeline}
                  civilLoading={page.civilLoading}
                />
              ) : null}
            </>
          ) : null}
          {tab === "times" ? (
            <>
              <MuhurtaTimeline p={vedicDay.p} nowMin={nowMin} isVedicToday={page.isToday && !page.clockUserAdjusted} />
              {/* Festivals, their details and saits are the day's own: the udaya payload carries them. */}
              {data ? <DinVisheshSection accordion p={wheelData ?? data} /> : null}
              <DayElementBoard name="panchaka-rahita" location={location} dateAd={vedicDay.dateAd} atMin={boardMin} />
              <DayElementBoard name="lagna" location={location} dateAd={vedicDay.dateAd} atMin={boardMin} />
              <DayElementBoard name="hora" location={location} dateAd={vedicDay.dateAd} atMin={boardMin} />
              <DayElementBoard name="choghadiya" location={location} dateAd={vedicDay.dateAd} atMin={boardMin} />
              <DayElementBoard name="chandrabala" location={location} dateAd={vedicDay.dateAd} atMin={boardMin} />
              <DayElementBoard name="tarabala" location={location} dateAd={vedicDay.dateAd} atMin={boardMin} />
              {data ? <NivasShoolCard p={data} fallback={wheelData} /> : null}
            </>
          ) : null}
          {tab === "gochar" ? (
            <>
              {/* The planets at sunrise (lagna and every graha), then the chart, the wheel and what is coming. */}
              {wheelData || showWheelSkeleton ? (
                <DayTimeline
                  noChart
                  only="planets"
                  p={wheelData}
                  loading={showWheelSkeleton}
                  dateAd={page.civilAnchor}
                  isToday={page.isToday}
                  timezone={page.timeZone}
                  mode={page.dayCycleMode}
                  civil={page.civilTimeline}
                  civilLoading={page.civilLoading}
                  renderStatus={(mark) => (
                    <GrahaStatusBadges planetKey={mark.planetKey} isRetrograde={mark.isRetrograde} isCombust={mark.isCombust} size={mark.size} />
                  )}
                />
              ) : null}
              <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                {data ? (
                  <SunriseD1ChartPanel
                    p={data}
                    renderChart={(houses) => <D1Chart houses={houses} />}
                    renderLegend={() => <GrahaStatusLegend className="mt-1" />}
                  />
                ) : null}
                {page.jdUt != null && page.civilAnchor ? (
                  <PlanetEventsPanel
                    jdUt={page.jdUt}
                    refDateAd={page.civilAnchor}
                    location={location.params}
                    onViewMore={() =>
                      navigate({
                        to: "/gochar",
                        search: patroRouteLinkSearch("/gochar", location, langEra) as never,
                      })
                    }
                  />
                ) : null}
              </div>
              {wheelData || showWheelSkeleton ? (
                <>
                  <PanchangaWheel
                    p={wheelData}
                    loading={showWheelSkeleton}
                    bsYear={bs.year}
                    bsMonthNe={bs.monthName}
                    bsDay={bs.day}
                    isToday={page.isToday}
                    timezone={page.timeZone}
                    locationLabel={page.locationLabel}
                    civil={page.isCivilMode}
                    atTimeDayState={dayState.kind === "input" ? dayState : undefined}
                    calendarPick={{
                      era: browseEra,
                      year: pickerYear,
                      month: pickerMonth,
                      day: pickerDay,
                      yearOptions: pickerYearOptions,
                      todayAd: page.todayAd,
                      clock,
                      locationParams: location.params,
                      onCommit: handleCalendarCommit,
                      onEraChange: setDisplayEra,
                      gridEra: isGregorianBrowse ? "ad" : "bs",
                    }}
                  />
                  {wheelData ? (
                    <Link
                      to="/panchanga/year"
                      search={currentPatroYearRangeLinkSearch(location, langEra)}
                      className={cn(
                        "inline-flex justify-center",
                        panchangaPageClasses.page.yearLink,
                        panchangaPageClasses.page.yearLinkText,
                        "transition-colors hover:bg-secondary/10 hover:text-secondary",
                      )}
                    >
                      <CalendarRange className="size-4" />
                      {page.copy.yearLink}
                    </Link>
                  ) : null}
                </>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      <div className={cn("flex flex-col", panchangaPageClasses.page.sections)}>
        {page.loadError && (
          <div className={cn(panchangaPageClasses.page.errorBox, panchangaPageClasses.page.errorText)}>{page.copy.error}</div>
        )}

        {tab === "today" && dayP ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <AngaCard p={vedicDayP ?? angaData ?? dayP} />
            <SunMoonCard p={vedicDayP ?? dayP} />
            <PadaCard p={vedicDayP ?? angaData ?? dayP} />
            <RituCard p={vedicDayP ?? dayP} />
            {/* वैदिक समय: the ghati clock between sunrise and sunset. */}
            <GhatiClock sunrise={page.sunrise} sunset={page.sunset} timezone={page.timeZone} />
          </div>
        ) : null}
      </div>

      <GocharPromoCard
        className="mt-7 max-sm:px-2.5"
        onPress={() =>
          navigate({
            to: "/gochar",
            search: patroRouteLinkSearch("/gochar", location, langEra) as never,
          })
        }
      />

      <RelatedPageLinks className="max-sm:px-2.5" />

      <SeoContentSection route="panchanga" />
    </div>
  );
}
