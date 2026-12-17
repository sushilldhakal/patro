import { InnerPage } from "@/components/account/AccountList";
import { LockScreenCardSettings } from "@/components/account/LockScreenCard";
import { useLocale } from "@/lib/i18n";

/** Preferences → Appearance → Widgets → Lock Screen card (iOS). */
export default function LockScreenCardScreen() {
  const { t } = useLocale();
  return (
    <InnerPage title={t("ui.settings.card_page")} subtitle={t("ui.settings.card_page_body")}>
      <LockScreenCardSettings />
    </InnerPage>
  );
}
