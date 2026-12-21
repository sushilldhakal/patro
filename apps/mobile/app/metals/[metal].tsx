import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { space } from "@vedic-patro/design-tokens";
import { RANGE_DAYS, countSince, useMetalDetail, type MetalId, type NepseRange } from "@vedic-patro/features/home";
import { BackHeader } from "@/components/home/BackHeader";
import { useNavBottomPadding, PAGE_HORIZONTAL_PADDING } from "@/lib/mobile-nav";
import { MetalPriceLines } from "@/components/home/MarketCards";
import { MarketChart, useMarketChartCopy } from "@/components/market/MarketChart";
import { RangeTabs } from "@/components/market/RangeTabs";
import { RateTable } from "@/components/home/RateTable";
import { StarButton } from "@/components/market/MarketParts";
import { metalTint } from "@/components/home/TintCard";
import { SkeletonPulse } from "@/components/ui/SkeletonPulse";
import { Text } from "@/components/ui/Text";
import { useThemeColors } from "@/lib/theme-context";
import { useLocale } from "@/lib/i18n";

/** Gold and silver are published once a day, about a year back. */
const METAL_RANGES: NepseRange[] = ["1W", "1M", "6M", "1Y"];

/** One metal: today's price per tola and per 10 grams, then every published day. */
export default function MetalScreen() {
  const { metal } = useLocalSearchParams<{ metal: string }>();
  const id: MetalId = metal === "silver" || metal === "gold22" ? metal : "gold";
  const page = useMetalDetail(id);
  const { t } = useLocale();
  const [range, setRange] = useState<NepseRange>("6M");
  const chartCopy = useMarketChartCopy();
  const colors = useThemeColors();
  const navBottom = useNavBottomPadding(false);
  const title = page.card?.name ?? page.copy.title;
  return (
    <View className="flex-1 bg-background">
      <BackHeader title={title} subtitle={page.copy.subtitle} right={<StarButton kind="metal" id={id} />} />
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: PAGE_HORIZONTAL_PADDING,
          paddingTop: space.sm,
          paddingBottom: navBottom + space["2xl"],
          gap: space.lg,
        }}
      >
        {page.status === "loading" ? (
          <SkeletonPulse className="h-96 rounded-2xl" />
        ) : null}
        {page.card ? (
          <View className="gap-4">
            <View className="rounded-2xl border border-border bg-card p-4">
              <MetalPriceLines
                card={page.card}
                tola={page.copy.tola}
                tenGram={page.copy.tenGram}
                large
              />
              <Text className="mt-2 text-xs text-muted-foreground">
                {page.card.date} · {page.copy.note}
              </Text>
              {id === "gold22" ? (
                <Text className="mt-1 text-xs text-muted-foreground">
                  {t("metals.gold22_note")}
                </Text>
              ) : null}
            </View>
            <Text className="text-base font-bold text-foreground">
              {page.copy.history}
            </Text>
            <View className="gap-3 rounded-2xl border border-border bg-card p-3">
              <MarketChart
                labels={page.chart.labels}
                format={page.chart.format}
                lines={[
                  {
                    label: page.copy.tola,
                    values: page.chart.values,
                    color: id === "silver" ? colors.mutedForeground : metalTint(id),
                  },
                ]}
                visible={countSince(page.chart.dates, RANGE_DAYS[range])}
                resetKey={`${id}:${range}`}
                copy={chartCopy}
              />
              <RangeTabs ranges={METAL_RANGES} value={range} onChange={setRange} />
            </View>
            <RateTable
              head={[page.copy.date, page.copy.tola, page.copy.tenGram]}
              rows={page.rows.map((r) => ({
                key: r.date,
                cells: [r.date, r.tola, r.tenGram],
              }))}
            />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
