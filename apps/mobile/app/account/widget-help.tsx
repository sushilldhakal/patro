import { InnerPage } from "@/components/account/AccountList";
import { WidgetHelp } from "@/components/account/WidgetStudio";
import { useLocale } from "@/lib/i18n";

/** Preferences → Appearance → Widgets → How to add. */
export default function WidgetHelpScreen() {
  const { t } = useLocale();
  return (
    <InnerPage title={t("ui.settings.widget_help")}>
      <WidgetHelp />
    </InnerPage>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
