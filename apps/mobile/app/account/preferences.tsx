import { useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { InnerPage } from "@/components/account/AccountList";
import { AppearanceSettings, AstrologyPreferences, GeneralPreferences, HomeScreenSettings, UnitsSettings, WidgetStyleSettings } from "@/components/account/SettingsPanel";
import { TabPill } from "@/components/navigation/PageTabs";
import { useLocale } from "@/lib/i18n";

type Tab = "general" | "appearance" | "astrology";
const TABS: { id: Tab; ionicon: string }[] = [
  { id: "general", ionicon: "options-outline" },
  { id: "appearance", ionicon: "color-palette-outline" },
  { id: "astrology", ionicon: "planet-outline" },
];

/**
 * Profile → Preferences: language, dates and units; the theme and the home screen; the calculation — on three tabs.
 * The open tab rides in the address too: switching Drik / Surya redraws the app, and the page comes back on it.
 */
export default function PreferencesScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(TABS.some((x) => x.id === params.tab) ? (params.tab as Tab) : "general");
  return (
    <InnerPage title={t("ui.settings.preferences")} subtitle={t("ui.settings.preferences_hero")}>
      <TabPill
        options={TABS.map((x) => ({
          key: x.id,
          label: t(`ui.settings.tab_${x.id}`),
          ionicon: x.ionicon,
          active: tab === x.id,
          onPress: () => {
            setTab(x.id);
            router.setParams({ tab: x.id });
          },
        }))}
      />
      {tab === "general" ? (
        <View className="gap-6">
          <GeneralPreferences />
          <UnitsSettings />
        </View>
      ) : tab === "appearance" ? (
        <View className="gap-6">
          <AppearanceSettings />
          <HomeScreenSettings />
          <WidgetStyleSettings />
        </View>
      ) : (
        <AstrologyPreferences />
      )}
    </InnerPage>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
