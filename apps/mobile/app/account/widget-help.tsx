import { useLocalSearchParams } from "expo-router";
import { InnerPage } from "@/components/account/AccountList";
import { WidgetHelp } from "@/components/account/WidgetStudio";
import { useLocale } from "@/lib/i18n";

/** Preferences → Widgets → How to add: Home Screen and Lock Screen tabs (`?where=lock` opens the second). */
export default function WidgetHelpScreen() {
  const { t } = useLocale();
  const where = useLocalSearchParams<{ where?: string }>().where === "lock" ? "lock" : "home";
  return (
    <InnerPage title={t("ui.settings.widget_help")}>
      <WidgetHelp where={where} />
    </InnerPage>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
