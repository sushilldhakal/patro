import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "@vedic-patro/i18n/react";
import { useNavigate } from "@tanstack/react-router";
import {
  adaptHomeView,
  homeViewsFor,
  plannerDays,
  isPlannerView,
  PlannerPrimaryDateContext,
  parseHomeView,
  useDayMarks,
  useUserEvents,
  useBestSlots,
  usePersonalDays,
  usePlannerText,
  type HomeView,
  type PersonalColumn,
  type PlannerViewKind,
} from "@vedic-patro/features/events";
import { HOME_VIEW_ICONS, PlannerView } from "@vedic-patro/ui/kit/events";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { EventEditorDialog } from "@/components/events/NewEventButton";
import { PersonalReadingDialog } from "@/components/events/PersonalReadingDialog";
import { adToBS, bsToAdOrNull } from "@vedic-patro/domain/calendar/bs-calendar";
import { shiftDate } from "@vedic-patro/domain/calendar/event-time";
import { DEFAULT_PANCHANGA_LOCATION } from "@vedic-patro/read-models/geography/panchanga-location";
import { updateEvent, type CalendarEvent } from "@vedic-patro/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth/AuthContext";
import { useHomeMonth, type CalendarMonthContext } from "@vedic-patro/features/home";
import { fetchMonthCalendar, fetchPanchangaDay, panchangaKeys, type CalendarDay } from "@/lib/api";
import { applyMonthLimits } from "@vedic-patro/features/patro-date";
import { civilIsoFromDate, parseCivilIsoToDate } from "@vedic-patro/domain/calendar/patro-day";

import type { PanchangaLocation } from "@/components/panchanga/use-panchanga-location";
import { PanchangaMonthGrid } from "@/components/panchanga/PanchangaMonthGrid";
import { buildPatroDaySearch } from "@/lib/url-state";
import {
  patroDayFetchFromApiBsParts,
  patroDayFetchFromApiDateAd,
} from "@/lib/patro-day-url";
import { getLocalStorageItem, setLocalStorageItem } from "@vedic-patro/ui/browser-storage";
import { PatroCalendarHeader } from "@/components/patro-date";
import { isGregorianEraBrowse } from "@vedic-patro/domain/calendar/patro-month-labels";
import type { PatroMonthBrowse } from "@/hooks/use-patro-month-browse";
import { CalendarMoonPhaseIcon } from "@vedic-patro/ui/kit/panchanga";
import { BsCalendarGrid } from "@vedic-patro/ui/kit/shell";
import { VedicPatroLoader } from "./VedicPatroLoader";
import { DayDetailModal } from "./DayDetailModal";
import { useLocale } from "@/i18n/locale";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@vedic-patro/design-tokens/cn";
import { patroMdRail } from "@/lib/patro-classes";
import { minWidthQuery } from "@vedic-patro/design-tokens";
import { calendarClasses } from "@vedic-patro/design-tokens/classes/calendar-classes";

const ASIDE_SIDEBAR_MQ = minWidthQuery("xl");

function anchorDateForBrowseMonth(
  browseYear: number,
  browseMonth: number,
  days: CalendarDay[],
  todayAd: string | undefined,
  isGregorian: boolean,
): Date {
  if (todayAd && days.some((d) => d.date_ad === todayAd)) {
    return parseCivilIsoToDate(todayAd);
  }
  const first = days.find((d) => d.day === 1) ?? days[0];
  if (first?.date_ad) return parseCivilIsoToDate(first.date_ad);
  if (isGregorian) return new Date(browseYear, browseMonth - 1, 1, 12, 0, 0, 0);
  return todayAd ? parseCivilIsoToDate(todayAd) : new Date();
}

type HomePatroView = HomeView;
export type { HomePatroView };
export const HOME_PATRO_VIEW_KEY = "dhakalPatroHomePatroView";

export function loadHomePatroView(): HomePatroView {
  const saved = getLocalStorageItem(HOME_PATRO_VIEW_KEY);
  return parseHomeView(saved);
}

export type { CalendarMonthContext };

interface Props {
  onDaySelect?: (day: CalendarDay | null) => void;
  onMonthContextChange?: (ctx: CalendarMonthContext) => void;
  aside?: ReactNode;
  /** Rendered under the calendar / monthly patro grid (home left column). */
  belowPatro?: ReactNode;
  holidays?: ReactNode;
  showMonthHeader?: boolean;
  /** Home: toggle between BS calendar and monthly panchanga patro. */
  enablePatroToggle?: boolean;
  patroView?: HomePatroView;
  onPatroViewChange?: (view: HomePatroView) => void;
  location?: PanchangaLocation;
  onLocationChange?: (location: PanchangaLocation) => void;
  todayAd?: string;
  /** URL-backed month/year/era (Home). */
  monthBrowse: PatroMonthBrowse;
}

export function CalendarView({
  onDaySelect,
  onMonthContextChange,
  aside,
  belowPatro,
  holidays,
  showMonthHeader = true,
  enablePatroToggle = false,
  patroView: patroViewProp,
  onPatroViewChange,
  location,
  onLocationChange,
  todayAd,
  monthBrowse,
}: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { lang } = useLocale();
  const { isAuthenticated } = useAuth();
  const userEvents = useUserEvents(isAuthenticated);
  const era = monthBrowse.era;
  const year = monthBrowse.year;
  const month = monthBrowse.month;
  const isGregorian = isGregorianEraBrowse(era);
  const adYear = isGregorian ? year : 0;
  const adMonth = isGregorian ? month : 0;
  const [selected, setSelected] = useState<CalendarDay | null>(null);
  const [internalPatroView, setInternalPatroView] = useState<HomePatroView>(() =>
    enablePatroToggle ? loadHomePatroView() : "calendar",
  );
  const lastMonthContextKey = useRef("");
  const lastMonthDays = useRef<CalendarDay[] | null>(null);
  // Seven day columns need room: a narrow screen gets Multi Day (two days) instead of Week.
  const wideEnough = useMediaQuery(minWidthQuery("md"));
  const patroView = enablePatroToggle ? adaptHomeView(patroViewProp ?? internalPatroView, wideEnough) : (patroViewProp ?? internalPatroView);
  const isPanchangaPatro = enablePatroToggle && patroView === "panchanga";
  const plannerKind: PlannerViewKind | null = enablePatroToggle && isPlannerView(patroView) ? patroView : null;
  const queryClient = useQueryClient();
  // The planner views (week, day, year, list) centre on this AD date; an event is open for editing, or a slot for a new one.
  const [anchor, setAnchor] = useState(() => todayAd ?? new Date().toISOString().slice(0, 10));
  /** A festival or holiday tapped in the planner: its dialog, as the app's sheet. */
  /** The day's personal reading, opened from the planner's "तपाईंको दिन" chip. */
  const [personalDetail, setPersonalDetail] = useState<{ date: string; column: PersonalColumn } | null>(null);
  const [markDetail, setMarkDetail] = useState<{ date: string; name: string; holiday: boolean } | null>(null);
  const [editor, setEditor] = useState<{ event?: CalendarEvent; slot?: { date: string; time: string; end?: string; endDate?: string; title?: string } } | null>(null);
  const plannerRange =
    plannerKind === "list" ? { from: anchor, to: shiftDate(anchor, 60) } : plannerKind === "year" || plannerKind == null ? { from: anchor, to: anchor } : { from: plannerDays(plannerKind, anchor)[0]!, to: plannerDays(plannerKind, anchor).at(-1)! };
  const dayMarks = useDayMarks(plannerRange.from, plannerRange.to, location?.params, plannerKind != null);
  const windowDays = plannerKind === "week" || plannerKind === "day" || plannerKind === "multi" ? plannerDays(plannerKind, anchor) : [];
  const daySlots = useBestSlots(windowDays, location?.params ?? DEFAULT_PANCHANGA_LOCATION.params, windowDays.length > 0);
  const personalDays = usePersonalDays(windowDays, location?.params ?? DEFAULT_PANCHANGA_LOCATION.params, isAuthenticated && windowDays.length > 0);
  const asideInSidebar = useMediaQuery(ASIDE_SIDEBAR_MQ);

  const switchPatroView = (next: HomePatroView) => {
    if (patroViewProp === undefined) setInternalPatroView(next);
    onPatroViewChange?.(next);
    if (enablePatroToggle) setLocalStorageItem(HOME_PATRO_VIEW_KEY, next);
    setSelected(null);
    onDaySelect?.(null);
  };

  const homeMonth = useHomeMonth({
    era,
    year,
    month,
    location: location?.params,
    fetchMonth: fetchMonthCalendar,
    panchangaView: isPanchangaPatro,
    onLimits: applyMonthLimits,
  });
  const { monthDays, gridDays, publicHolidayDates, context: monthContext } = homeMonth;
  const monthFetchError = homeMonth.error;
  const isEnriching = homeMonth.enriching;

  useEffect(() => {
    if (!onMonthContextChange) return;
    const key = `${monthContext.year}|${monthContext.month}|${monthContext.adYear}|${monthContext.adMonth}|${monthContext.isAdCalendar}|${monthDays.length}`;
    if (lastMonthContextKey.current === key && lastMonthDays.current === monthDays) return;
    lastMonthContextKey.current = key;
    lastMonthDays.current = monthDays;
    onMonthContextChange(monthContext);
  }, [monthContext, monthDays, onMonthContextChange]);

  // Stepping the planner into another month (BS or AD, as browsed) moves the header's month with it.
  useEffect(() => {
    if (!plannerKind) return;
    const shown = isGregorian
      ? { year: Number(anchor.slice(0, 4)), month: Number(anchor.slice(5, 7)) }
      : adToBS(new Date(`${anchor}T12:00:00`));
    if (shown.year !== year || shown.month !== month) monthBrowse.setYearMonth(shown.year, shown.month);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor, plannerKind]);

  const panchangaGridDate = useMemo(
    () => anchorDateForBrowseMonth(year, month, monthDays, todayAd, isGregorian),
    [year, month, monthDays, todayAd, isGregorian],
  );

  function selectDay(day: CalendarDay) {
    if (isPanchangaPatro && location) {
      const display = { era, language: lang };
      const state = day.date_ad
        ? patroDayFetchFromApiDateAd(day.date_ad, display)
        : patroDayFetchFromApiBsParts({ year, month, day: day.day }, display);
      navigate({
        to: "/panchanga",
        search: buildPatroDaySearch(location, state),
      });
      return;
    }
    setSelected(day);
    onDaySelect?.(day);
  }

  function goToPanchangaDay(d: Date) {
    if (!location) return;
    const display = { era, language: lang };
    navigate({
      to: "/panchanga",
      search: buildPatroDaySearch(
        location,
        patroDayFetchFromApiDateAd(civilIsoFromDate(d), display),
      ),
    });
  }

  const calendarBlock = isPanchangaPatro ? (
    <PanchangaMonthGrid
      date={panchangaGridDate}
      browseYear={year}
      browseMonth={month}
      locationParams={location?.params}
      onPickDay={goToPanchangaDay}
      gridEra={isGregorian ? "ad" : era === "bbs" ? "bbs" : "bs"}
    />
  ) : (
    <>
      {monthFetchError && (
        <div className="mb-3 rounded-xl border border-warning/25 bg-warning-surface px-3.5 py-2 text-sm text-base text-warning">
          {t("calendar.enrich_error")}
        </div>
      )}

      <div className="relative" aria-busy={isEnriching}>
        {isEnriching && (
          <div
            className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-background/70 backdrop-blur-[2px]"
            role="status"
            aria-live="polite"
          >
            <VedicPatroLoader size={88} label={t("common.enriching")} />
          </div>
        )}
        <BsCalendarGrid
          key={`${lang}-${isGregorian ? `${adYear}-${adMonth}` : `${year}-${month}`}`}
          days={gridDays}
          publicHolidayDates={publicHolidayDates}
          selectedAdDate={selected?.date_ad}
          onSelectDay={selectDay}
          isEnriching={isEnriching}
          todayAd={todayAd}
          primaryDate={isGregorian ? "ad" : "bs"}
          events={userEvents.events}
          saitSource={(day) => {
            const state = patroDayFetchFromApiDateAd(day.date_ad, { era, language: lang });
            return { queryKey: panchangaKeys.daySelection(state, location?.params), queryFn: () => fetchPanchangaDay(state, location?.params) };
          }}
          className={calendarClasses.gridWide}
          moon={(info) => <CalendarMoonPhaseIcon tithiIndex={info.tithiIndex} title={info.title} className="size-full" />}
        />
      </div>

      {!asideInSidebar && !aside ? (
        <DayDetailModal
          day={selected}
          bsYear={year}
          bsMonth={month}
          publicHolidayDates={publicHolidayDates}
          location={location}
          onClose={() => {
            setSelected(null);
            onDaySelect?.(null);
          }}
        />
      ) : null}
    </>
  );

  const plannerBlock = plannerKind ? (
    <PlannerView
      view={plannerKind}
      anchor={anchor}
      primaryDate={isGregorian ? "ad" : "bs"}
      onAnchorChange={setAnchor}
      onViewChange={switchPatroView}
      events={userEvents.events}
      marks={dayMarks.marks}
      slots={daySlots.slots}
      yogas={daySlots.yogas}
      personal={personalDays.columns}
      todayAd={todayAd ?? new Date().toISOString().slice(0, 10)}
      onOpenEvent={(event) => setEditor({ event })}
      onOpenMark={(date, name, holiday) => setMarkDetail({ date, name, holiday })}
      onOpenPersonal={(date, column) => setPersonalDetail({ date, column })}
      onCreateAt={(date, time, extra) => (isAuthenticated ? setEditor({ slot: { date, time, ...extra } }) : undefined)}
      onMoveEvent={async (event, times) => {
        const { id: _id, ...input } = event;
        await updateEvent(event.id, { ...input, ...times });
        void queryClient.invalidateQueries({ queryKey: ["events"] });
      }}
    />
  ) : null;
  const shownBlock = (
    // The planner and its dialogs print dates in the browsed calendar (वि.सं. or ई.सं.).
    <PlannerPrimaryDateContext.Provider value={isGregorian ? "ad" : "bs"}>
      {plannerBlock ?? calendarBlock}
      {editor ? <EventEditorDialog editing={editor.event} slot={editor.slot} onClose={() => setEditor(null)} /> : null}
      <PersonalReadingDialog detail={personalDetail} onClose={() => setPersonalDetail(null)} />
      <MarkDialog
        mark={markDetail}
        onClose={() => setMarkDetail(null)}
        onOpenDay={(date) => {
          setMarkDetail(null);
          const state = patroDayFetchFromApiDateAd(date, { era, language: lang });
          void navigate({ to: "/panchanga", search: buildPatroDaySearch(location ?? DEFAULT_PANCHANGA_LOCATION, state) });
        }}
      />
    </PlannerPrimaryDateContext.Provider>
  );

  const headerPrevDisabled = homeMonth.prevDisabled;
  const headerNextDisabled = homeMonth.nextDisabled;

  const monthHeader = showMonthHeader ? (
    <div className={cn(patroMdRail, "mb-4 mt-2 max-md:pt-3 md:pt-0")}>
      {/* वि.सं. / ई.सं. lives in the site header (tablet, desktop) and the menu drawer (phone), not here. */}
      <PatroCalendarHeader
      era={era}
          year={year}
          month={month}
          onChange={(next) => {
            setSelected(null);
            onDaySelect?.(null);
            if (plannerKind) {
              const first = isGregorian ? new Date(next.year, next.month - 1, 1) : bsToAdOrNull(next.year, next.month, 1);
              if (first) setAnchor(`${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, "0")}-${String(first.getDate()).padStart(2, "0")}`);
            }
            monthBrowse.setYearMonth(next.year, next.month);
          }}
          onEraChange={(nextEra) => monthBrowse.commitEraYear(nextEra, year)}
          segments={
            enablePatroToggle
              ? homeViewsFor(wideEnough).map((view) => ({
                  key: view,
                  label: view === "calendar" ? t("common.month") : t(view === "panchanga" ? "calendar.mode_panchanga" : `calendar.view_${view}`),
                  active: patroView === view,
                  icon: HOME_VIEW_ICONS[view],
                  onPress: () => switchPatroView(view),
                }))
              : undefined
          }
          segmentsLabel={t("calendar.patro_mode_aria")}
          prevDisabled={headerPrevDisabled}
          nextDisabled={headerNextDisabled}
          location={location}
          onLocationChange={onLocationChange}
        />
    </div>
  ) : null;

  if (!showMonthHeader && !aside && !holidays) {
    return <div>{shownBlock}</div>;
  }

  if (aside || holidays) {
    return (
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] xl:items-stretch xl:gap-3.75 max-sm:gap-4">
        <div className="min-w-0">
          {monthHeader}
          {shownBlock}
          {belowPatro}
        </div>
        {aside ? (
          <div className="flex min-w-0 flex-col xl:min-h-full max-sm:px-2.5">{aside}</div>
        ) : null}
        {holidays}
      </div>
    );
  }

  return (
    <>
      {monthHeader}
      {calendarBlock}
    </>
  );
}

/**
 * A festival or public holiday from the planner, drawn as the app's sheet: the name, what kind of day it
 * is, its date in BS and AD, all day, and a way to that day's panchanga. A sheet from the bottom on a phone.
 */
function MarkDialog({
  mark,
  onClose,
  onOpenDay,
}: {
  mark: { date: string; name: string; holiday: boolean } | null;
  onClose: () => void;
  onOpenDay: (date: string) => void;
}) {
  const tx = usePlannerText();
  return (
    <Dialog open={mark != null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className={calendarClasses.markSheet}>
        {mark ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1 pr-8">
              <span className={mark.holiday ? "text-sm font-semibold text-danger" : "text-sm font-semibold text-warning"}>
                {tx.t(mark.holiday ? "sections.public_holiday" : "holidays.festival")}
              </span>
              <DialogTitle className="text-xl font-bold leading-snug">{mark.name}</DialogTitle>
            </div>
            <div className={calendarClasses.markDateBox}>
              <span className="text-base font-semibold">{tx.dayHeading(mark.date)}</span>
              <span className="text-sm text-muted-foreground">
                {tx.adShort(mark.date)} · {tx.t("events.all_day")}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onOpenDay(mark.date)}
              className={calendarClasses.markOpenDay}
            >
              {tx.t("events.open_day")}
            </button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
