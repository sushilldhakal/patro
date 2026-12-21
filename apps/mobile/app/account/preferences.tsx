import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { InnerPage } from "@/components/account/AccountList";
import { AppearanceSettings, AyanamshaSettings, HomeScreenSettings, UnitsSettings } from "@/components/account/SettingsPanel";
import { useLocale } from "@/lib/i18n";

/**
 * Settings → Calculation (`?tab=calculation`: the ayanamsha) or Appearance & home (the theme, time and units, the
 * home screen's sections). Old links' `astrology` opens Calculation; `general` and `appearance` open Appearance & home.
 */
export default function PreferencesScreen() {
  const { t } = useLocale();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  if (tab === "calculation" || tab === "astrology") {
    return (
      <InnerPage title={t("ui.settings.group_calculation")}>
        <AyanamshaSettings />
      </InnerPage>
    );
  }
  return (
    <InnerPage title={t("ui.settings.group_appearance_home")} subtitle={t("ui.settings.appearance_home_body")}>
      <View className="gap-6">
        <AppearanceSettings />
        <UnitsSettings />
        <HomeScreenSettings />
      </View>
    </InnerPage>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
