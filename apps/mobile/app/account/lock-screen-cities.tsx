import { InnerPage } from "@/components/account/AccountList";
import { LockScreenCitySettings } from "@/components/account/LockScreenCard";
import { useLocale } from "@/lib/i18n";

/** Lock Screen card → Cities (iOS). */
export default function LockScreenCitiesScreen() {
  const { t } = useLocale();
  return (
    <InnerPage title={t("ui.settings.card_cities")}>
      <LockScreenCitySettings />
    </InnerPage>
  );
}
