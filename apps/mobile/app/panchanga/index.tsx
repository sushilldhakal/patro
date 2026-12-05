import { useState } from "react";
import { DayTimeline } from "@vedic-patro/ui/kit/panchanga";
import { GrahaStatusBadges } from "@/components/graha/GrahaStatusBadges";
import type { NavIconName } from "@vedic-patro/icons";
import { Pressable, ScrollView, View } from "react-native";
import { Text } from "@/components/ui/Text";
import { useRouter } from "expo-router";
import { Ionicons } from "@/components/icons/Ionicons";
import { DayCycleToggle } from "@/components/panchanga/DayCycleToggle";
import { PageTabs } from "@/components/navigation/PageTabs";
import { PanchangaWheel } from "@/components/panchanga/PanchangaWheel";
import { PanchangaAsidePanels } from "@/components/panchanga/PanchangaAsidePanels";
import { AccordionChevron, DayElementBoard } from "@/components/panchanga/DayElementBoard";
import { NivasShoolCard } from "@/components/panchanga/DayTimeSections";
import { AngaCard, PadaCard, RituCard, SunMoonCard } from "@/components/panchanga/PanchangaTodayCards";
import { MuhurtaTimeline } from "@/components/panchanga/MuhurtaTimeline";
import { parseHHMM } from "@vedic-patro/domain/panchanga/time-format";
import { getSunrise } from "@vedic-patro/read-models/panchanga/panchanga-format";
import { useNowMinutes, useStripDays } from "@/components/panchanga/use-strip-days";
import { PanchangaDateNav } from "@/components/panchanga/PanchangaDateNav";
import { useAppPanchangaPage } from "@/components/panchanga/use-app-panchanga-page";
import {
  DinVisheshSection,
} from "@vedic-patro/ui/kit/panchanga";
import { GhatiClock, GocharPromoCard, PanchangaDayStrip } from "@vedic-patro/ui/kit/panchanga";
import { ErrorState, LoadingState } from "@/components/ui/States";
import { useInPanchangaTabsShell } from "@/components/panchanga/PanchangaTabsShell";
import { useThemeColors } from "@/lib/theme-context";
import { useNavBottomPadding, pageTopPadding, PAGE_HORIZONTAL_PADDING, PAGE_HORIZONTAL_PADDING_WIDE } from "@/lib/mobile-nav";
import { useBreakpoint } from "@/lib/responsive";
import { useDeferredMount } from "@/lib/use-deferred-mount";
import { cn } from "@vedic-patro/design-tokens/cn";
import { panchangaPageClasses } from "@vedic-patro/design-tokens/classes/panchanga-page-classes";
import { usePageRefreshControl } from "@/components/ui/PageRefreshControl";
import { useWindowReminder } from "@/components/reminders/use-window-reminder";
import { resolveWindowKey } from "@/lib/notifications/window-key";
import { PageBackBar } from "@/components/navigation/PageBackBar";
import { useLocale } from "@/lib/i18n";
import { Reveal } from "@/components/ui/Reveal";
import { ScrollHero } from "@/components/ui/ScrollHero";
import { PageScrollView } from "@/components/ui/PageScrollView";
import { RelatedPageLinks } from "@/components/related/RelatedPageLinks";

/** Daily panchanga — the app's drawing of `usePanchangaPage` (@vedic-patro/features). */
/** Under the page (no sidebar), this much width fits the chart and the planet events side by side. */
const TWO_COLUMN_MIN_WIDTH = 700;

type PanchangaTab = "today" | "times" | "gochar";
/** The day split by what the reader is after: the day's panchanga, its times (muhurta and hora), the sky (gochar). */
const PANCHANGA_TABS: [PanchangaTab, string, NavIconName][] = [
  ["today", "ui.panchanga.tab_today", "calendar-days"],
  ["times", "ui.panchanga.tab_times", "calendar-check"],
  ["gochar", "ui.panchanga.tab_gochar", "orbit"],
];

/** Drawn once the screen is idle again: the heavy charts wait behind what is read first. */
function Later({ children }: { children: React.ReactNode }) {
  return useDeferredMount() ? <>{children}</> : null;
}

export default function PanchangaScreen() {
  const colors = useThemeColors();
  const router = useRouter();
  const { width, isTablet, isCompact } = useBreakpoint();
  const navBottom = useNavBottomPadding(isTablet);
  const inShell = useInPanchangaTabsShell();
  const pagePadH = inShell ? 0 : isCompact ? PAGE_HORIZONTAL_PADDING : PAGE_HORIZONTAL_PADDING_WIDE;
  const [tab, setTab] = useState<PanchangaTab>("today");
  /* The wheel, the nine sections and the aside's chart are below the fold on a
     phone; drawing them with the date bar and timeline in one frame is what held
     the screen blank on open. They follow as soon as the screen has drawn. */
  const belowFold = useDeferredMount();
  const refreshControl = usePageRefreshControl();
  const { page, location, setLocation, ready, date, setDate, clock, adDateStr, commitCalendar } = useAppPanchangaPage();
  const { wheelData, data, angaData, bs, showWheelSkeleton } = page;

  // The strip runs sunrise to sunrise, day after day; the muhurta cards follow the same days.
  // From the chosen time and the day's sunrise at once; the time-based reading that also says so loads
  // a moment later, and waiting for it flashed the next day's strip first.
  const clockMin = parseHHMM(clock);
  const riseMin = wheelData ? parseHHMM(getSunrise(wheelData)) : null;
  const beforeSunrise = data?.before_sunrise_of_civil_day ?? (clockMin != null && riseMin != null && clockMin < riseMin);
  const stripDays = useStripDays(adDateStr, location.params, wheelData, beforeSunrise, page.dayCycleMode === "Calendar Day");
  const nowMin = useNowMinutes(page.timeZone, page.todayAd);
  // Before sunrise the chosen time is still the previous date's Vedic day (01:00 on Thursday is
  // Wednesday's day), so the muhurta and hora tabs read that day, as the panchanga above does.
  const vedicDay = stripDays[0] ?? { dateAd: adDateStr, p: wheelData };
  // Before sunrise the sections read that same Vedic day too: वार and sunrise do not change until
  // sunrise, so at 01:30 on Thursday it is still बुधवार, as the banner above says.
  const vedicDayP = beforeSunrise ? vedicDay.p : undefined;
  // The day's own reading draws at once; the time-based one (worked out on the phone) replaces it.
  const dayP = data ?? wheelData;
  // The boards mark the slot the page's clock is in (past midnight, on the Vedic day of the date before).
  // On another date the clock only sits at sunrise until the reader picks a time, so nothing is "now" there.
  const boardMin = clockMin != null && (page.isToday || page.clockUserAdjusted) ? clockMin + (vedicDay.dateAd < adDateStr ? 1440 : 0) : undefined;
  const { t, pick } = useLocale();
  const reminder = useWindowReminder();

  if (page.failed) {
    return (
      <ScrollView
        refreshControl={refreshControl}
        className="flex-1 bg-background"
        contentContainerStyle={{ paddingBottom: navBottom, paddingHorizontal: pagePadH, paddingTop: pageTopPadding(isCompact) }}
      >
        <PageBackBar title={t("ui.floating_nav.panchanga")} fallback="/hub/panchanga" />
        <ErrorState message={page.copy.error} onRetry={page.retry} />
      </ScrollView>
    );
  }

  // Only while the saved place is unknown (primed at launch, so rarely). While
  // the day loads, the page below draws its own skeletons under a live date bar.
  if (!ready) {
    return (
      <ScrollView
        refreshControl={refreshControl}
        className="flex-1 bg-background"
        contentContainerStyle={{ paddingBottom: navBottom, paddingHorizontal: pagePadH, paddingTop: pageTopPadding(isCompact) }}
      >
        <LoadingState />
      </ScrollView>
    );
  }

  const tabs = (
    <PageTabs
      options={PANCHANGA_TABS.map(([key, labelKey, navIcon]) => ({
        key,
        label: t(labelKey),
        navIcon,
        active: tab === key,
        onPress: () => setTab(key),
      }))}
    />
  );

  const errorBox = page.loadError ? (
    <View className={panchangaPageClasses.page.errorBox}>
      <Text className={panchangaPageClasses.page.errorText}>{page.copy.error}</Text>
    </View>
  ) : null;

  return (
    <PageScrollView
      refreshControl={refreshControl}
      className="mx-auto w-full max-w-page flex-1 bg-background"
      contentContainerStyle={{
        paddingBottom: navBottom,
        paddingTop: pageTopPadding(isCompact),
        paddingHorizontal: pagePadH,
      }}
      showsVerticalScrollIndicator={false}
    >
      {tabs}
      <View className={panchangaPageClasses.page.mainColumn}>
        <Reveal index={0}>
        <ScrollHero>
        <PanchangaDateNav
          date={date}
          onDateChange={setDate}
          todayAd={page.todayAd}
          adDateStr={adDateStr}
          wheelData={wheelData}
          clock={clock}
          onClockChange={page.changeClock}
          location={location}
          onLocationChange={setLocation}
        />
        </ScrollHero>
        </Reveal>
      </View>

      {belowFold ? (
      <View className={cn(panchangaPageClasses.page.sections, "-mt-2")}>
        {errorBox}

        {tab === "today" ? (
          <>
            {/* The दिन-चक्र band with its अहोरात्र / दिन-रात switch, then the chart that follows it. */}
            {wheelData || showWheelSkeleton ? (
              <View className="-mb-4">
              <Reveal>
                <DayTimeline
                  noChart
                  only="toggle"
                  p={wheelData}
                  loading={showWheelSkeleton}
                  dateAd={adDateStr}
                  isToday={page.isToday}
                  mode={page.dayCycleMode}
                  onModeChange={page.setDayCycleMode}
                  civil={page.civilTimeline}
                  civilLoading={page.civilLoading}
                  bandAction={<DayCycleToggle mode={page.dayCycleMode} onModeChange={page.setDayCycleMode} />}
                />
              </Reveal>
              </View>
            ) : null}
            <Reveal>
            {/* Edge to edge, like the weather page's hourly table: the hours need every point. */}
            <View style={{ marginHorizontal: -pagePadH }}>
              <PanchangaDayStrip days={stripDays} browsedAd={adDateStr} todayAd={page.todayAd} nowMin={nowMin} mode={page.dayCycleMode} />
            </View>
            </Reveal>
            {dayP ? (
              <View className={panchangaPageClasses.page.sectionStack}>
                <Reveal><AngaCard p={vedicDayP ?? angaData ?? dayP} /></Reveal>
                <Reveal><SunMoonCard p={vedicDayP ?? dayP} /></Reveal>
                <Reveal><PadaCard p={vedicDayP ?? angaData ?? dayP} /></Reveal>
                <Reveal><RituCard p={vedicDayP ?? dayP} /></Reveal>
                {/* वैदिक समय: the ghati clock between sunrise and sunset. */}
                <Reveal><GhatiClock sunrise={page.sunrise} sunset={page.sunset} timezone={page.timeZone} /></Reveal>
              </View>
            ) : null}
          </>
        ) : null}

        {tab === "times" ? (
          <>
            <Reveal>
            <MuhurtaTimeline
              p={vedicDay.p}
              nowMin={nowMin}
              // The live time's own Vedic day: browsing today with the clock not moved by hand.
              isVedicToday={page.isToday && !page.clockUserAdjusted}
              remindLabel={t("ui.home.set_a_reminder")}
              onRemind={(period) => {
                reminder.arm(period.remindId);
                void reminder.open({
                  windowKey: resolveWindowKey(period),
                  subtitle: `${pick(period.ne, period.en)} · ${period.time}`,
                });
              }}
            />
            </Reveal>
            {/* Festivals, their details and saits are the day's own: the udaya
                payload carries them, the at-time one only names the festivals. */}
            {data ? (
              <Reveal>
                <DinVisheshSection p={wheelData ?? data} accordion={{ chevron: (open) => <AccordionChevron open={open} /> }} onOpenDay={() => router.push(`/day/${adDateStr}` as never)} />
              </Reveal>
            ) : null}
            <Reveal><DayElementBoard name="panchaka-rahita" location={location} dateAd={vedicDay.dateAd} atMin={boardMin} /></Reveal>
            <Reveal><DayElementBoard name="lagna" location={location} dateAd={vedicDay.dateAd} atMin={boardMin} /></Reveal>
            <Reveal><DayElementBoard name="hora" location={location} dateAd={vedicDay.dateAd} atMin={boardMin} /></Reveal>
            <Reveal><DayElementBoard name="choghadiya" location={location} dateAd={vedicDay.dateAd} atMin={boardMin} /></Reveal>
            <Reveal><DayElementBoard name="chandrabala" location={location} dateAd={vedicDay.dateAd} atMin={boardMin} /></Reveal>
            <Reveal><DayElementBoard name="tarabala" location={location} dateAd={vedicDay.dateAd} atMin={boardMin} /></Reveal>
            {data ? <Reveal><NivasShoolCard p={data} fallback={wheelData} title={t("sections.nivas_shool")} /></Reveal> : null}
          </>
        ) : null}

        {tab === "gochar" ? (
          <>
            {/* The planets at sunrise (lagna and every graha), then the chart and what is coming, then the wheel. */}
            {wheelData || showWheelSkeleton ? (
              <Reveal>
                <DayTimeline
                  noChart
                  only="planets"
                  p={wheelData}
                  loading={showWheelSkeleton}
                  dateAd={adDateStr}
                  isToday={page.isToday}
                  needleClock={page.clockUserAdjusted ? clock : undefined}
                  showNeedle={page.clockUserAdjusted || page.isToday}
                  mode={page.dayCycleMode}
                  civil={page.civilTimeline}
                  civilLoading={page.civilLoading}
                  renderStatus={(mark) => (
                    <GrahaStatusBadges planetKey={mark.planetKey} isRetrograde={mark.isRetrograde} isCombust={mark.isCombust} size={mark.size} />
                  )}
                />
              </Reveal>
            ) : null}
            <Reveal>
            <PanchangaAsidePanels
              showClock={false}
              sunrise={page.sunrise}
              sunset={page.sunset}
              timezone={page.timeZone}
              chartData={data}
              jdUt={page.jdUt}
              refDateAd={page.civilAnchor}
              location={location.params}
              planetEventsHref="/gochar"
              twoColumn={width >= TWO_COLUMN_MIN_WIDTH}
            />
            </Reveal>
            {/* Only the wheel (the heaviest drawing) waits for an idle moment; the planets and the chart show at once. */}
            <Later>
            {wheelData || showWheelSkeleton ? (
              <>
                <Reveal>
                <PanchangaWheel
                  p={wheelData}
                  loading={showWheelSkeleton}
                  bsYear={bs.year}
                  bsMonthNe={bs.monthName}
                  bsDay={bs.day}
                  isToday={page.isToday}
                  timezone={page.timeZone}
                  locationLabel={page.locationLabel}
                  clock={clock}
                  calendarPick={{
                    year: bs.year,
                    month: bs.month,
                    day: bs.day,
                    clock,
                    todayAd: page.todayAd,
                    onCommit: commitCalendar,
                  }}
                />
                </Reveal>
                {wheelData ? (
                  <Pressable
                    onPress={() => router.push("/panchanga/year")}
                    className={cn("flex-row active:bg-muted", panchangaPageClasses.page.yearLink)}
                  >
                    <Ionicons name="calendar-outline" size={16} color={colors.foreground} />
                    <Text className={panchangaPageClasses.page.yearLinkText}>
                      {page.copy.yearLink}
                    </Text>
                  </Pressable>
                ) : null}
              </>
            ) : null}
            </Later>
            <Reveal>
              <GocharPromoCard onPress={() => router.push("/gochar" as never)} />
            </Reveal>
          </>
        ) : null}

        <Reveal>
          <RelatedPageLinks />
        </Reveal>
      </View>
      ) : null}
      {reminder.element}
    </PageScrollView>
  );
}
