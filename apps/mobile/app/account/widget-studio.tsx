import { AppShell } from "@/components/AppShell";
import { WidgetStudio } from "@/components/account/WidgetStudio";
import { PageBackBar } from "@/components/navigation/PageBackBar";
import { useLocale } from "@/lib/i18n";

/** Preferences → Appearance → Widgets → Widget Studio: every widget drawn with today's content, the looks picked here. */
export default function WidgetStudioScreen() {
  const { t } = useLocale();
  return (
    <AppShell title={t("ui.settings.studio")} showHeader={false}>
      <PageBackBar title={t("ui.settings.studio")} fallback="/account" />
      <WidgetStudio />
    </AppShell>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
