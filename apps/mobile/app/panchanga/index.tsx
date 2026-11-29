import { useMemo } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Text } from "@/components/ui/Text";
import { useRouter } from "expo-router";
import { Ionicons } from "@/components/icons/Ionicons";
import { DayTimeline, EphemerisModeBanner } from "@vedic-patro/ui/kit/panchanga";
import { GrahaStatusBadges } from "@/components/graha/GrahaStatusBadges";
import { PanchangaWheel } from "@/components/panchanga/PanchangaWheel";
import { PanchangaAsidePanels } from "@/components/panchanga/PanchangaAsidePanels";
import { useDayCycleTabs } from "@/components/panchanga/use-day-cycle-tabs";
import { PanchangaDateNav } from "@/components/panchanga/PanchangaDateNav";
import { useAppPanchangaPage } from "@/components/panchanga/use-app-panchanga-page";
import {
  DinVisheshSection,
  NivasShoolSection,
  PanchangCoreSection,
  BalamSection,
  PanchakaLagnaSection,
  RashiSection,
  RituSection,
  SunMoonSamvatSection,
} from "@vedic-patro/ui/kit/panchanga";
import { GocharPromoCard } from "@vedic-patro/ui/kit/panchanga";
import { ErrorState, LoadingState } from "@/components/ui/States";
import { useInPanchangaTabsShell } from "@/components/panchanga/PanchangaTabsShell";
import { useThemeColors } from "@/lib/theme-context";
import { useNavBottomPadding, pageTopPadding, PAGE_HORIZONTAL_PADDING, PAGE_HORIZONTAL_PADDING_WIDE, PANCHANGA_SIDEBAR_SPLIT, PANCHANGA_SIDEBAR_WIDTH } from "@/lib/mobile-nav";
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

export default function PanchangaScreen() {
  const colors = useThemeColors();
  const router = useRouter();
  const { width, isTablet, isCompact } = useBreakpoint();
  const navBottom = useNavBottomPadding(isTablet);
  const inShell = useInPanchangaTabsShell();
  const pagePadH = inShell ? 0 : isCompact ? PAGE_HORIZONTAL_PADDING : PAGE_HORIZONTAL_PADDING_WIDE;
  const splitSidebar = width >= PANCHANGA_SIDEBAR_SPLIT;
  /* The wheel, the nine sections and the aside's chart are below the fold on a
     phone; drawing them with the date bar and timeline in one frame is what held
     the screen blank on open. They follow as soon as the screen has drawn. */
  const belowFold = useDeferredMount();
  const refreshControl = usePageRefreshControl();
  const { page, location, setLocation, ready, date, setDate, clock, adDateStr, commitCalendar } = useAppPanchangaPage();
  const { wheelData, data, angaData, bs, showWheelSkeleton, dayCycleMode, setDayCycleMode } = page;

  const dayCycleTabs = useDayCycleTabs(dayCycleMode, setDayCycleMode);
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
      <>
      <View
        className="gap-4"
        style={splitSidebar ? { flexDirection: "row", alignItems: "flex-start", gap: 20 } : undefined}
      >
        {/* flex-1 only beside the sidebar: stacked in the scroll column it has a zero
            basis and was squeezed under the aside when that mounted. */}
        <View className={cn(splitSidebar && "flex-1", panchangaPageClasses.page.mainColumn)}>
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
            tabs={dayCycleTabs.tabs}
            tabsLabel={dayCycleTabs.label}
            location={location}
            onLocationChange={setLocation}
          />
          </ScrollHero>
          </Reveal>
          {page.timeBased ? <EphemerisModeBanner p={page.ephemeris ? data : undefined} clock={clock} viewedDateAd={page.civilAnchor} /> : null}
          {wheelData || showWheelSkeleton ? (
            <Reveal index={1}>
            <DayTimeline
              p={wheelData}
              loading={showWheelSkeleton}
              dateAd={adDateStr}
              isToday={page.isToday}
              timezone={page.timeZone}
              needleClock={page.clockUserAdjusted ? clock : undefined}
              showNeedle={page.clockUserAdjusted || page.isToday}
              mode={dayCycleMode}
              civil={page.civilTimeline}
              civilLoading={page.civilLoading}
              remindLabel={t("ui.home.set_a_reminder")}
              savedPulseRef={reminder.savedPulseRef}
              onRemind={(period) => {
                reminder.arm(period.remindId);
                void reminder.open({
                  windowKey: resolveWindowKey(period),
                  subtitle: `${pick(period.ne, period.en)} · ${period.time}`,
                });
              }}
              renderStatus={(mark) => (
                <GrahaStatusBadges planetKey={mark.planetKey} isRetrograde={mark.isRetrograde} isCombust={mark.isCombust} size={mark.size} />
              )}
            />
            </Reveal>
          ) : null}
        </View>

        {splitSidebar || belowFold ? (
        <View
          className={panchangaPageClasses.page.aside}
          style={
            splitSidebar
              ? { width: PANCHANGA_SIDEBAR_WIDTH, flexShrink: 0, alignSelf: "flex-start" }
              : { width: "100%" }
          }
        >
          <Reveal index={2}>
          <PanchangaAsidePanels
            sunrise={page.sunrise}
            sunset={page.sunset}
            timezone={page.timeZone}
            chartData={data}
            jdUt={page.jdUt}
            refDateAd={page.civilAnchor}
            location={location.params}
            planetEventsHref="/gochar"
            twoColumn={!splitSidebar && width >= TWO_COLUMN_MIN_WIDTH}
          />
          </Reveal>
        </View>
        ) : null}
      </View>

      {belowFold ? (
      <View className={panchangaPageClasses.page.sections}>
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

        {page.loadError ? (
          <View className={panchangaPageClasses.page.errorBox}>
            <Text className={panchangaPageClasses.page.errorText}>
              {page.copy.error}
            </Text>
          </View>
        ) : null}

        {data ? (
          <View className={panchangaPageClasses.page.sectionStack}>
            <Reveal><SunMoonSamvatSection p={data} /></Reveal>
            <Reveal><PanchangCoreSection p={angaData ?? data} /></Reveal>
            <Reveal><RashiSection p={angaData ?? data} /></Reveal>
            <Reveal><RituSection p={data} /></Reveal>
            <Reveal><BalamSection p={angaData ?? data} clock={clock} /></Reveal>
            <Reveal><PanchakaLagnaSection p={angaData ?? data} clock={clock} /></Reveal>
            <Reveal><NivasShoolSection p={data} fallback={wheelData} /></Reveal>
            {/* Festivals, their details and saits are the day's own: the udaya
                payload carries them, the at-time one only names the festivals. */}
            <Reveal><DinVisheshSection p={wheelData ?? data} /></Reveal>
          </View>
        ) : null}

        <Reveal>
          <GocharPromoCard onPress={() => router.push("/gochar" as never)} />
        </Reveal>
        <Reveal>
          <RelatedPageLinks />
        </Reveal>
      </View>
      ) : null}
      {reminder.element}
      </>
    </PageScrollView>
  );
}
