import { NowHero } from "@vedic-patro/ui/kit/panchanga";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAdhikMaasPage, type AdhikMaasView } from "@vedic-patro/features/adhik-maas";
import { usePatroYearBrowse } from "@vedic-patro/features/patro-date";
import { panchakClasses as pc } from "@vedic-patro/design-tokens/classes/panchak-classes";
import { cn } from "@vedic-patro/design-tokens/cn";
import { adhikMaasClasses as a } from "@vedic-patro/design-tokens/classes/adhik-maas-classes";
import { AppShell } from "@/components/AppShell";
import { PageTabs } from "@/components/navigation/PageTabs";
import { PatroYearNavBlock } from "@/components/patro-date/PatroYearNavBlock";
import { useLocale } from "@/lib/i18n";
import { Text } from "@/components/ui/Text";
import { LoadingState } from "@/components/ui/States";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { patroNoteBox } from "@/lib/patro-classes";
import { useBreakpoint } from "@/lib/responsive";

/** Malamas: the year's adhik months and its kshaya month, a tab each (`useAdhikMaasPage`, @vedic-patro/features). */
export default function AdhikMaasScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const { width } = useBreakpoint();
  // The home notice opens a BS year (?year=2085); otherwise the reader's own era.
  const params = useLocalSearchParams<{ year?: string }>();
  const linkedYear = Number(params.year);
  const linked = Number.isInteger(linkedYear) && linkedYear > 0;
  // A linked year is a BS year; otherwise null falls back to the era of the calendar preference.
  const { era, setEra, year, setYear } = usePatroYearBrowse(linked ? { year: linkedYear } : undefined, {
    era: linked ? "bs" : null,
  });
  const [tab, setTab] = useState<"adhik" | "kshaya">("adhik");
  const page = useAdhikMaasPage({ year, era, kshayaYears: tab === "kshaya" });
  const nearbyWidth = width >= 640 ? "19%" : "48%";
  const view =
    tab === "adhik"
      ? {
          ...page.copy,
          months: page.months.map((m) => ({ ...m, note: m.nijNote })),
          yearsTitle: page.copy.nearbyTitle,
          years: page.nearby,
          learn: page.learn,
          observe: page.observe,
        }
      : {
          ...page.copy,
          ...page.kshayaCopy,
          months: page.kshayaMonths.map((m) => ({ ...m, note: m.adhikNote })),
          years: page.kshayaYears,
          learn: page.kshayaLearn,
          observe: page.kshayaObserve,
        };

  return (
    <AppShell title={t("adhik_page.malamas")} showHeader={false}>
      <PageTabs
        options={[
          { key: "adhik", label: t("adhik_page.tab_adhik"), navIcon: "calendar-plus", active: tab === "adhik", onPress: () => setTab("adhik") },
          { key: "kshaya", label: t("adhik_page.tab_kshaya"), navIcon: "calendar-x", active: tab === "kshaya", onPress: () => setTab("kshaya") },
        ]}
      />
      <PatroYearNavBlock className="mb-0" era={era} onEraChange={setEra} year={year} onYearChange={setYear} place={false} />
      {tab === "adhik" && page.hero ? <NowHero hero={page.hero} /> : null}

      <View className={cn(patroNoteBox, "mt-4")}>
        <Text className={pc.introText} style={nepaliTextStyle()}>
          {view.intro}
        </Text>
      </View>

      <View className={cn(pc.windows, "mt-4")}>
        <Text className={pc.sectionTitle} style={nepaliTextStyle()}>
          {view.resultTitle}
        </Text>
        {!page.supported ? (
          <Text className={pc.noData} style={nepaliTextStyle()}>
            {page.copy.unsupported}
          </Text>
        ) : page.status === "loading" ? (
          <LoadingState label={page.copy.loading} />
        ) : page.status === "error" ? (
          <Text className={pc.errorText} style={nepaliTextStyle()}>
            {page.copy.error}
          </Text>
        ) : !view.months.length ? (
          <View className={pc.periodCard}>
            <Text className={pc.noData} style={nepaliTextStyle()}>
              {view.none}
            </Text>
          </View>
        ) : (
          view.months.map((m) => <MonthCard key={m.key} month={m} bsLabel={page.copy.bsLabel} adLabel={page.copy.adLabel} />)
        )}
      </View>

      {view.years.length ? (
        <View className={cn(pc.panel, "mt-4")}>
          <Text className={pc.panelTitleSpaced} style={nepaliTextStyle()}>
            {view.yearsTitle}
          </Text>
          <View className={a.nearbyGrid}>
            {view.years.map((y) => (
              <Pressable
                key={y.year}
                onPress={() => setYear(y.year)}
                accessibilityRole="button"
                accessibilityState={{ selected: y.active }}
                style={{ width: nearbyWidth }}
                className={cn(a.nearbyChip, "active:opacity-80", y.active ? a.nearbyChipActive : a.nearbyChipIdle)}
              >
                <Text className={a.nearbyYear} style={nepaliTextStyle()}>
                  {y.label}
                </Text>
                <Text className={y.month ? a.nearbyMonth : a.nearbyNone} style={nepaliTextStyle()}>
                  {y.month === undefined ? "…" : (y.month ?? page.copy.nearbyNone)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <View className={cn(pc.panelLearn, "mt-4")}>
        <Text className={pc.panelTitle} style={nepaliTextStyle()}>
          {view.learnTitle}
        </Text>
        {view.learn.map((block) => (
          <View key={block.key}>
            <Text className={pc.learnHeading} style={nepaliTextStyle()}>
              {block.title}
            </Text>
            <Text className={pc.learnBody} style={nepaliTextStyle()}>
              {block.body}
            </Text>
          </View>
        ))}
        <Pressable onPress={() => router.push(`/learn/${page.learnSlug}`)} accessibilityRole="link" className="self-start active:opacity-70">
          <Text className={a.readMore} style={nepaliTextStyle()}>
            {page.copy.readMore}
          </Text>
        </Pressable>
      </View>

      <View className={cn(pc.panel, "mt-4")}>
        <Text className={pc.panelTitleSpaced} style={nepaliTextStyle()}>
          {view.observeTitle}
        </Text>
        <View className={pc.prohibitedList}>
          {view.observe.map((item, i) => (
            <View key={item.key} className={cn(pc.prohibitedItem, i === view.observe.length - 1 && "border-b-0 pb-0")}>
              <Text className={pc.itemTitle} style={nepaliTextStyle()}>
                {item.title}
              </Text>
              <Text className={pc.itemDesc} style={nepaliTextStyle()}>
                {item.body}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </AppShell>
  );
}

/** A lunar month's name, length and BS and AD span. */
function MonthCard({ month, bsLabel, adLabel }: { month: Omit<AdhikMaasView, "nijNote"> & { note: string }; bsLabel: string; adLabel: string }) {
  const { width } = useBreakpoint();
  return (
    <View className={pc.periodCard}>
      <View className={pc.periodHead}>
        <Text className={a.cardName} style={nepaliTextStyle()}>
          {month.name}
        </Text>
        <View className={pc.varietyBadge}>
          <Text className={pc.varietyText} style={nepaliTextStyle()}>
            {month.days}
          </Text>
        </View>
      </View>
      <View className={width >= 640 ? "flex-row gap-4" : "gap-4"}>
        {[
          { label: bsLabel, value: month.bsRange },
          { label: adLabel, value: month.adRange },
        ].map((b) => (
          <View key={b.label} className={cn(pc.boundary, "flex-1")}>
            <Text className={pc.boundaryLabel} style={nepaliTextStyle()}>
              {b.label}
            </Text>
            <Text className={pc.boundaryValue} style={nepaliTextStyle()}>
              {b.value}
            </Text>
          </View>
        ))}
      </View>
      {month.note ? (
        <Text className={pc.duration} style={nepaliTextStyle()}>
          {month.note}
        </Text>
      ) : null}
    </View>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
