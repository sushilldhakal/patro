import { useLocalSearchParams } from "expo-router";
import { InnerPage } from "@/components/account/AccountList";
import { WidgetHelp } from "@/components/account/WidgetStudio";
import { useLocale } from "@/lib/i18n";

/** Preferences → Widgets → How to add (`?where=home|lock`): the phone acts out the steps. */
export default function WidgetHelpScreen() {
  const { t } = useLocale();
  const where = useLocalSearchParams<{ where?: string }>().where === "lock" ? "lock" : "home";
  return (
    <InnerPage title={t(where === "lock" ? "ui.settings.help_lock" : "ui.settings.help_home")}>
      <WidgetHelp where={where} />
    </InnerPage>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
