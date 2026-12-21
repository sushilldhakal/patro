import { NowHero } from "@vedic-patro/ui/kit/panchanga";
import { useMemo, useState } from "react";
import { TextInput } from "react-native";
import { useRouter } from "expo-router";
import { __iconNode as chevronDown } from "lucide-react/dist/esm/icons/chevron-down.mjs";
import { __iconNode as chevronUp } from "lucide-react/dist/esm/icons/chevron-up.mjs";
import { AD_MONTH_NAMES, AD_MONTH_NAMES_NE, WEEKDAYS_SHORT, WEEKDAYS_SHORT_NE } from "@vedic-patro/domain/calendar/bs-calendar";
import { todayAdStringInTimezone } from "@vedic-patro/domain/calendar/zoned-time";
import { useLocale } from "@/lib/i18n";
import { __iconNode as flag } from "lucide-react/dist/esm/icons/flag.mjs";
import { __iconNode as partyPopper } from "lucide-react/dist/esm/icons/party-popper.mjs";
import { __iconNode as searchIcon } from "lucide-react/dist/esm/icons/search.mjs";
import { __iconNode as circleX } from "lucide-react/dist/esm/icons/circle-x.mjs";
import { useHolidaysPage, type HolidayRow } from "@vedic-patro/features/holidays";
import { Box, Icon, Pressable, Text } from "@vedic-patro/ui";
import { cn } from "@vedic-patro/design-tokens/cn";
import { holidaysClasses } from "@vedic-patro/design-tokens/classes/holidays-classes";
import { AppShell } from "@/components/AppShell";
import { PatroYearNavBlock } from "@/components/patro-date/PatroYearNavBlock";
import { SeoContentSection } from "@/components/seo/SeoContentSection";
import { Staged } from "@/components/ui/Deferred";
import { useThemeColors } from "@/lib/theme-context";
import { usePatroYearBrowse } from "@/lib/use-patro-year-browse";
import { usePanchangaLocation } from "@/lib/use-panchanga-location";
import { LoadingState } from "@/components/ui/States";
import { PageTabs } from "@/components/navigation/PageTabs";
import { useGrowingCount } from "@/lib/use-deferred-mount";

/**
 * Holidays — the app's drawing of `useHolidaysPage` (@vedic-patro/features).
 * What is fetched, the rows, search and copy are shared with the
 * website; this file only lays it out. The year and era live in screen state here.
 */
export default function HolidaysScreen() {
  const colors = useThemeColors();
  const { era, setEra, year, setYear } = usePatroYearBrowse();
  const { location } = usePanchangaLocation();
  const page = useHolidaysPage({ year, era, location: location.params });
  const { t, digits } = useLocale();
  const [pastOpen, setPastOpen] = useState(false);
  // The year on now opens at today: what is still to come first, the ones over folded under one row.
  // Not while searching, where everything that matches is listed.
  const split = useMemo(() => {
    if (page.search.trim()) return null;
    const today = todayAdStringInTimezone(new Date(), location.params.timezone ?? "Asia/Kathmandu");
    const endOf = (row: HolidayRow) => {
      const d = new Date(`${String(row.sortValues.adDate)}T12:00:00Z`);
      if (Number.isNaN(d.getTime())) return "";
      d.setUTCDate(d.getUTCDate() + Math.max(1, Number(row.sortValues.days) || 1) - 1);
      return d.toISOString().slice(0, 10);
    };
    const past = page.rows.filter((row) => endOf(row) !== "" && endOf(row) < today);
    if (past.length === 0 || past.length === page.rows.length) return null;
    const pastSet = new Set(past);
    return { upcoming: page.rows.filter((row) => !pastSet.has(row)), past };
  }, [page.rows, page.search, location.params.timezone]);
  const renderList = (rows: HolidayRow[]) => <HolidayList rows={rows} adFirst={era === "ad"} showHoliday={page.tab === "festivals"} empty={page.copy.empty} />;

  return (
    <AppShell title={page.copy.title} showHeader={false}>
      <PageTabs
        options={page.tabs.map((tab) => ({
          key: tab.id,
          label: tab.count > 0 ? `${tab.label} · ${tab.countLabel}` : tab.label,
          icon: tab.id === "holidays" ? flag : partyPopper,
          active: tab.active,
          onPress: () => page.setTab(tab.id),
        }))}
      />
      <PatroYearNavBlock
        className="mb-8"
        era={era}
        onEraChange={setEra}
        year={year}
        onYearChange={setYear}
        gregorianRange={page.gregorianRange}
        place={false}
      />
      {page.hero ? <NowHero hero={page.hero} /> : null}


      <Box className={cn("mb-8 mt-4 flex-row items-center gap-2 px-3", holidaysClasses.searchBox, "max-w-full")}>
        <Icon node={searchIcon} size="md" />
        <TextInput
          className={cn("flex-1", holidaysClasses.searchInput)}
          value={page.search}
          onChangeText={page.setSearch}
          placeholder={page.copy.searchPlaceholder}
          placeholderTextColor={colors.mutedForeground}
        />
        {page.search ? (
          <Pressable onPress={() => page.setSearch("")} label={page.copy.searchPlaceholder}>
            <Icon node={circleX} size="md" tone="muted" />
          </Pressable>
        ) : null}
      </Box>

      {page.status === "error" ? (
        <Box className={cn("mb-8", holidaysClasses.errorBox)}>
          <Text className={holidaysClasses.errorText}>{page.copy.error}</Text>
        </Box>
      ) : page.status === "loading" ? (
        <LoadingState label={page.copy.loading} />
      ) : (
        // A year is a few hundred rows; the first screenful draws with the page.
        <>
          <Staged items={split ? split.upcoming : page.rows} first={30}>
            {(rows) => renderList(rows)}
          </Staged>
          {split ? (
            <>
              <Pressable onPress={() => setPastOpen((v) => !v)} label={t("holidays.past_count", { count: digits(split.past.length) })} className={cn("mb-8", holidaysClasses.pastToggle)}>
                <Text className={holidaysClasses.pastToggleText}>{t("holidays.past_count", { count: digits(split.past.length) })}</Text>
                <Icon node={pastOpen ? chevronUp : chevronDown} size="md" tone="muted" />
              </Pressable>
              {pastOpen ? renderList(split.past) : null}
            </>
          ) : null}
        </>
      )}
      <SeoContentSection route="holidays" />
    </AppShell>
  );
}

/** The holidays as a list, one card per month: the date on the left, the name and what it is beside it.
 *  Everything fits the screen; the table it replaces hid half its columns off to the right. */
function HolidayList({ rows, adFirst, showHoliday, empty }: { rows: HolidayRow[]; adFirst: boolean; showHoliday: boolean; empty: string }) {
  const { t, lang, digits } = useLocale();
  const router = useRouter();
  const shown = useGrowingCount(rows.length, rows);
  if (rows.length === 0) return <Text className={cn("mb-8", holidaysClasses.emptyText)}>{empty}</Text>;
  const en = lang === "en";
  const groups: { title: string; rows: (HolidayRow & { day: string; weekday: string; other: string })[] }[] = [];
  for (const row of rows.slice(0, shown)) {
    const iso = String(row.sortValues.adDate);
    const at = new Date(`${iso}T12:00:00Z`);
    const dated = !Number.isNaN(at.getTime());
    const adMonth = dated ? (en ? AD_MONTH_NAMES : AD_MONTH_NAMES_NE)[at.getUTCMonth()]! : "";
    const adDay = dated ? digits(at.getUTCDate()) : "";
    // "मंसिर १७": the month's name, then the day.
    const cut = row.bsDate.lastIndexOf(" ");
    const bsMonth = cut > 0 ? row.bsDate.slice(0, cut) : row.bsDate;
    const bsDay = cut > 0 ? row.bsDate.slice(cut + 1) : "";
    const title = adFirst ? `${adMonth} ${dated ? digits(at.getUTCFullYear()) : ""}`.trim() : bsMonth;
    const item = {
      ...row,
      day: adFirst ? adDay : bsDay,
      weekday: dated ? (en ? WEEKDAYS_SHORT : WEEKDAYS_SHORT_NE)[at.getUTCDay()]! : "",
      other: adFirst ? row.bsDate : `${adDay} ${adMonth}`.trim(),
    };
    const last = groups[groups.length - 1];
    if (last?.title === title) last.rows.push(item);
    else groups.push({ title, rows: [item] });
  }
  return (
    <Box className="mb-8 gap-5">
      {groups.map((group, g) => (
        <Box key={`${group.title}-${g}`} className="gap-2">
          <Text as="h2" className="text-base font-bold text-foreground">
            {group.title}
          </Text>
          <Box className={holidaysClasses.listCard}>
            {group.rows.map((row, i) => (
              <Pressable
                key={row.key}
                label={row.name}
                onPress={() => router.push(`/day/${String(row.sortValues.adDate)}`)}
                className={cn(holidaysClasses.listRow, i > 0 && "border-t border-border/60", "active:opacity-70")}
              >
                <Box className={holidaysClasses.dateBox}>
                  <Box className={cn(holidaysClasses.dateBoxTop, row.isPublic ? "bg-danger" : "bg-secondary")}>
                    <Text className={cn("text-diagram-sm font-bold", row.isPublic ? "text-background" : "text-secondary-foreground")}>{row.weekday}</Text>
                  </Box>
                  <Box className="flex-1 items-center justify-center">
                    <Text className="text-sm font-bold text-foreground">{row.day}</Text>
                  </Box>
                </Box>
                <Box className="min-w-0 flex-1 gap-0.5">
                  <Text className="text-base font-semibold text-foreground">{row.name}</Text>
                  <Text className="text-sm text-muted-foreground">
                    {[row.other, Number(row.sortValues.days) > 1 ? t("adhik_page.days", { count: row.days }) : null, row.type !== "—" ? row.type : null].filter(Boolean).join(" · ")}
                  </Text>
                </Box>
                {showHoliday && row.isPublic ? (
                  <Box className={holidaysClasses.holidayBadge}>
                    <Text className="text-xs font-bold text-danger">{t("holidays.public")}</Text>
                  </Box>
                ) : null}
              </Pressable>
            ))}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
