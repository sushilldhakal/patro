import { useSyncExternalStore } from "react";
import { skyNotice } from "@vedic-patro/domain/astronomy/sky-notice";
import { useTranslation } from "@vedic-patro/i18n/react";

/** True while the calendar's latest answer used the approximate Drik series (see `skyNotice`). */
export function useSkyApproximate(): boolean {
  return useSyncExternalStore(skyNotice.subscribe, skyNotice.get, skyNotice.get);
}

/** The line to show while the page's times are approximate, or null. */
export function useSkyApproximateNotice(): string | null {
  const approximate = useSkyApproximate();
  const { t } = useTranslation();
  return approximate ? t("offline.approximate_notice") : null;
}
