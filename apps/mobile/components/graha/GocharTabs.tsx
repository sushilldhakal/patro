import { useState } from "react";
import { adToBS } from "@vedic-patro/domain/calendar/bs-calendar";
import { civilPartsFromPickerDate } from "@vedic-patro/domain/calendar/patro-day";
import { resolveTimeZone, todayAdStringInTimezone } from "@vedic-patro/domain/calendar/zoned-time";
import { useBrowsedDay } from "@vedic-patro/features/patro-date";
import type { Era } from "@vedic-patro/domain/calendar/era";
import { AppShell } from "@/components/AppShell";
import { PageTabs } from "@/components/navigation/PageTabs";
import { PanchangaDateNav } from "@/components/panchanga/PanchangaDateNav";
import { defaultClockForTimezone } from "@vedic-patro/domain/panchanga/panchanga-mode";
import { GocharDayView } from "@/components/graha/GocharDayView";
import { GrahaAstaView } from "@/components/graha/GrahaAstaView";
import { GrahaVakriView } from "@/components/graha/GrahaVakriView";
import { GOCHAR_PAGE } from "@/lib/joined-pages";
import { useCalendarSystem, useLocale } from "@/lib/i18n";
import { usePanchangaLocation, type PanchangaLocation } from "@/lib/use-panchanga-location";

export type GocharDay = { date: Date; onDateChange: (d: Date) => void; location: PanchangaLocation; todayAd: string };
export type GrahaYear = { year: number; era: Era; location: PanchangaLocation };

/**
 * Gochar, retrograde and combustion: one page, three tabs. The shell and the date header are drawn here,
 * once, so a tab change swaps only the content; retrograde and combustion show the year of the chosen day.
 */
export function GocharTabs({ initial }: { initial: string }) {
  const { t } = useLocale();
  const { calendar } = useCalendarSystem();
  const [tab, setTab] = useState(initial);
  const { location, setLocation } = usePanchangaLocation();
  const tz = resolveTimeZone(undefined, location.params.timezone);
  const todayAd = todayAdStringInTimezone(new Date(), tz);
  const [date, setDate] = useBrowsedDay(() => new Date(`${todayAd}T12:00:00`));
  const [clock, setClock] = useState(() => defaultClockForTimezone(tz));
  const year: GrahaYear = calendar === "ad" ? { year: civilPartsFromPickerDate(date).year, era: "ad", location } : { year: adToBS(date).year, era: "bs", location };
  return (
    <AppShell title={t(GOCHAR_PAGE.labelKey)} showHeader={false}>
      <PageTabs
        options={GOCHAR_PAGE.tabs.map((x) => ({ key: x.href, label: t(x.labelKey), navIcon: x.icon, active: x.href === tab, onPress: () => setTab(x.href) }))}
      />
      <PanchangaDateNav
        date={date}
        onDateChange={setDate}
        todayAd={todayAd}
        clock={clock}
        onClockChange={setClock}
        location={location}
        onLocationChange={setLocation}
      />
      {tab === "/gochar" ? (
        <GocharDayView date={date} onDateChange={setDate} location={location} todayAd={todayAd} />
      ) : tab === "/panchanga/graha-vakri" ? (
        <GrahaVakriView {...year} />
      ) : (
        <GrahaAstaView {...year} />
      )}
    </AppShell>
  );
}
