import { AppShell } from "@/components/AppShell";
import { LockScreenCardSettings } from "@/components/account/LockScreenCard";
import { PageBackBar } from "@/components/navigation/PageBackBar";
import { useLocale } from "@/lib/i18n";

/** Preferences → Appearance → Widgets → Lock Screen card (iOS): the phone preview stays put while the choices scroll under it. */
export default function LockScreenCardScreen() {
  const { t } = useLocale();
  return (
    <AppShell title={t("ui.settings.card_page")} showHeader={false} scroll={false}>
      <PageBackBar title={t("ui.settings.card_page")} fallback="/account" />
      <LockScreenCardSettings />
    </AppShell>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
