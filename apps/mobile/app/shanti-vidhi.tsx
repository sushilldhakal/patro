import { useMemo, useState } from "react";
import { toAdStr } from "@vedic-patro/domain/calendar/patro-day";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import { Ionicons } from "@/components/icons/Ionicons";
import { useShantiPage } from "@vedic-patro/features/shanti";
import { YantraDrawing } from "@vedic-patro/ui/kit/yantra";
import { AppShell } from "@/components/AppShell";
import { PageBackBar } from "@/components/navigation/PageBackBar";
import { ShantiVidhiPanel } from "@/components/kundali/ShantiVidhiPanel";
import { PanchangaDateNav } from "@/components/panchanga/PanchangaDateNav";
import { defaultClockForTimezone } from "@vedic-patro/domain/panchanga/panchanga-mode";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { instantFromCivilIso } from "@vedic-patro/domain/calendar/instant-query";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";
import { usePanchangaLocation } from "@/lib/use-panchanga-location";
import { shantiClasses as sc } from "@vedic-patro/design-tokens/classes/shanti-classes";
import { cn } from "@vedic-patro/design-tokens/cn";
import { resolveTimeZone, todayAdStringInTimezone } from "@vedic-patro/domain/calendar/zoned-time";

export default function ShantiVidhiScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const colors = useThemeColors();
  const { location, setLocation } = usePanchangaLocation();
  const timezone = resolveTimeZone(undefined, location.params.timezone);
  const todayAd = todayAdStringInTimezone(new Date(), timezone);
  const [date, setDate] = useState(() => new Date(`${todayAd}T12:00:00`));
  const [clock, setClock] = useState(() => defaultClockForTimezone(timezone));

  const adDateStr = toAdStr(date);
  // Memoised — a new object each render would re-key every dependent query.
  const birthMoment = useMemo(
    () => instantFromCivilIso(adDateStr, clock),
    [adDateStr, clock],
  );

  const page = useShantiPage(birthMoment, location.params);

  return (
    <AppShell title={t("nav.shanti_vidhi")} showHeader={false}>
      <PageBackBar title={t("nav.shanti_vidhi")} fallback="/hub/jyotish" />
      <View className={sc.hero}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={page.navagraha.label}
          onPress={() => router.push("/yantra/navagraha")}
          className={sc.heroMark}
        >
          <YantraDrawing frame={page.navagraha.frame} label={page.navagraha.label} />
          <Text className={sc.heroMarkLabel} style={nepaliTextStyle(12)}>
            {page.navagraha.label}
          </Text>
        </Pressable>
        <Text className={cn(sc.heroSubtitle, "flex-1")} style={nepaliTextStyle(14)}>
          {page.copy.subtitle}
        </Text>
      </View>

      <View className={cn(sc.card, "overflow-hidden")}>
        <View className={sc.header}>
          <Ionicons name="person-outline" size={16} color={colors.secondary} />
          <Text className={sc.headerTitle} style={nepaliTextStyle(14)}>
            {page.copy.birthSection}
          </Text>
          <Text
            className={sc.headerMeta}
            style={nepaliTextStyle(12)}
            numberOfLines={1}
          >
            {page.copy.birthMeta}
          </Text>
        </View>

        <View className={sc.body}>
          <PanchangaDateNav
            date={date}
            onDateChange={setDate}
            todayAd={todayAd}
            clock={clock}
            onClockChange={setClock}
            location={location}
            onLocationChange={setLocation}
            adDateStr={adDateStr}
          />

          <ShantiVidhiPanel grahaShanti={page.grahaShanti} isError={page.isError} />
        </View>
      </View>
    </AppShell>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
