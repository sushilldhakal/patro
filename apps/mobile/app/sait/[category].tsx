import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useSaitPage } from "@vedic-patro/features/sait";
import { withAlpha } from "@vedic-patro/design-tokens";
import { saitClasses } from "@vedic-patro/design-tokens/classes/sait-classes";
import { cn } from "@vedic-patro/design-tokens/cn";
import { AppShell } from "@/components/AppShell";
import { SaitCeremonyLayout } from "@/components/sait/SaitCeremonyLayout";
import { PageTabs } from "@/components/navigation/PageTabs";
import { SaitProfileSelect } from "@/components/navigation/ProfileSelect";
import { SaitSources, SuitabilityLegend } from "@vedic-patro/ui/kit/jyotish";
import { SkeletonPulse } from "@/components/ui/SkeletonPulse";
import { Text } from "@/components/ui/Text";
import { Ionicons } from "@/components/icons/Ionicons";
import { suitabilityStyle } from "@/lib/sait-suitability-style";
import { useThemeColors } from "@/lib/theme-context";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { usePanchangaLocation } from "@/lib/use-panchanga-location";
import { usePatroYearBrowse } from "@/lib/use-patro-year-browse";
import { SAIT_PAGES } from "@/lib/joined-pages";
import { useSimhasthaSpans } from "@/lib/sait/simhastha";

/** A ceremony's page, or two ceremonies that belong together as tabs (lib/joined-pages). */
export default function SaitCategoryScreen() {
  const { category } = useLocalSearchParams<{ category: string }>();
  return <SaitTabs key={category} initial={category} />;
}

function SaitTabs({ initial }: { initial: string }) {
  const { t } = useLocale();
  const [href, setHref] = useState(`/sait/${initial}`);
  const joined = SAIT_PAGES.find((p) => p.tabs.some((x) => x.href === href));
  // Here, so the year stays when the tab changes.
  const browse = usePatroYearBrowse();
  return (
    <>
      {joined ? (
        <PageTabs
          options={joined.tabs.map((x) => ({ key: x.href, label: t(x.labelKey), navIcon: x.icon, active: x.href === href, onPress: () => setHref(x.href) }))}
        />
      ) : null}
      <SaitCategory category={href.slice("/sait/".length)} browse={browse} />
    </>
  );
}

/** A sait ceremony — the app's drawing of `useSaitPage` (@vedic-patro/features). */
function SaitCategory({ category, browse }: { category: string; browse: ReturnType<typeof usePatroYearBrowse> }) {
  const { t, lang, digits } = useLocale();
  const colors = useThemeColors();
  const verdictStyle = suitabilityStyle(colors);
  const { location, setLocation } = usePanchangaLocation();
  const { era, setEra, year, setYear } = browse;
  const page = useSaitPage(category, year, location.params);
  const { personalize } = page;
  // सिंहस्थ गुरु: say when Jupiter is in Simha this year, while the ceremony's rule for it is on.
  const simhasthaRule = page.content?.rules?.some((r) => r.id === "simhastha") ?? false;
  const simhasthaOn = simhasthaRule && (page.enabledRuleIds ? page.enabledRuleIds.has("simhastha") : true);
  const simhastha = useSimhasthaSpans(year, simhasthaOn && era === "bs", lang, digits);

  if (!page.known || !page.id) {
    return (
      <AppShell title={t("panchanga.tabs.sait")}>
        <Text className="text-sm text-muted-foreground" style={nepaliTextStyle()}>
          {page.copy.unknown}
        </Text>
      </AppShell>
    );
  }

  return (
    <SaitCeremonyLayout
      title={page.copy.title}
      subtitle={page.copy.subtitle}
      era={era}
      onEraChange={setEra}
      year={year}
      onYearChange={setYear}
      location={location}
      onLocationChange={setLocation}
      method={page.content?.method}
      rules={page.content?.rules}
      engineVersion={page.engineVersion}
      enabledRuleIds={page.enabledRuleIds}
      onToggleRule={page.toggleRule}
      rulesBusy={page.rulesBusy}
      nakshatraMode={page.nakshatraMode}
      onNakshatraModeChange={page.setNakshatraMode}
      days={page.days}
      count={page.count}
      notice={
        simhasthaOn && simhastha.length > 0 ? (
          <View className="gap-3">
            {simhastha.map((span) => (
              <View key={span.from} className={saitClasses.note}>
                <Text className={saitClasses.noteText} style={nepaliTextStyle(14)}>
                  {t("sait.simhastha_note", { from: span.from, to: span.to })}
                </Text>
              </View>
            ))}
          </View>
        ) : page.copy.requiresBirthDate ? (
          <View className={saitClasses.notice}>
            <View className={saitClasses.noticeIconWrap}>
              <Ionicons name="information-circle-outline" size={16} color={colors.secondary} />
            </View>
            <Text className={cn("flex-1", saitClasses.noticeText)} style={nepaliTextStyle()}>
              {page.copy.requiresBirthDate}
            </Text>
          </View>
        ) : null
      }
      profileControl={
        <>
          <SaitProfileSelect selectedId={personalize.selectedProfile?.id ?? null} onSelect={personalize.setSelectedProfile} />
          {personalize.selectedProfile ? <SuitabilityLegend counts={personalize.counts} /> : null}
        </>
      }
      suitabilityByDay={personalize.suitabilityByDay}
      personalizeByDay={personalize.personalizeByDay}
      footer={<SaitSources category={page.id} />}
      loading={page.loading}
      emptyLabel={page.copy.empty}
      countLabel={page.countLabel}
    >
      {!page.isMuhurta ? (
        page.loading ? (
          <View className={saitClasses.dateSkeletonList}>
            {[0, 1, 2].map((i) => (
              <SkeletonPulse key={i} className={saitClasses.dateSkeleton} />
            ))}
          </View>
        ) : page.months.length > 0 ? (
          <View className={saitClasses.dateList}>
            {page.months.map((m) => (
              <View key={m.key} className={saitClasses.dateRow}>
                <Text className={saitClasses.dateRowMonth} style={nepaliTextStyle()}>
                  {digits(m.label)}
                </Text>
                <View className={saitClasses.dateRowDays}>
                  {m.days.map((d) => {
                    const style = d.verdict ? verdictStyle[d.verdict] : null;
                    return (
                      <View
                        key={d.day}
                        style={style ? { backgroundColor: style.bg, borderColor: style.ring, borderWidth: 2 } : { backgroundColor: withAlpha(colors.success, 0.12) }}
                        className={saitClasses.dateChip}
                      >
                        <Text className={saitClasses.dateChipText} style={{ color: style ? style.fg : colors.success, ...nepaliTextStyle() }}>
                          {digits(d.label)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View className={saitClasses.noDates}>
            <Text className={saitClasses.noDatesText} style={nepaliTextStyle()}>
              {page.copy.noDates}
            </Text>
          </View>
        )
      ) : null}
    </SaitCeremonyLayout>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
