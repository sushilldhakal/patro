import { Platform } from "react-native";
import { InnerPage } from "@/components/account/AccountList";
import { WidgetStyleSettings } from "@/components/account/SettingsPanel";
import { useLocale } from "@/lib/i18n";

/** Settings → Widgets & lock screen: the Lock Screen card (iOS), Widget Studio and how to add a widget. */
export default function WidgetsSettingsScreen() {
  const { t } = useLocale();
  return (
    <InnerPage title={t(Platform.OS === "ios" ? "ui.settings.group_widgets" : "ui.settings.widgets")}>
      <WidgetStyleSettings />
    </InnerPage>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
