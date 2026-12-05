import { useEffect } from "react";
import { Alert, Linking, Platform } from "react-native";
import * as Updates from "expo-updates";
import { useTranslation } from "@/lib/i18n";
import { storeListingUrl } from "@/lib/store-links";

/**
 * Builds on these runtimes were replaced by a newer store release: the update runs inside the old
 * binary (it cannot be updated by an OTA), so the reader is sent to the store to install it. The
 * store's own auto-update decides when it installs; nothing in an app can force it.
 */
const OUTDATED_RUNTIMES = new Set(["1.2.2"]);
let shown = false;

/** Once per launch, tells a reader on an outdated store build that a newer version is waiting. */
export function useStoreUpdatePrompt(): void {
  const { t } = useTranslation();
  useEffect(() => {
    if (shown || __DEV__ || !OUTDATED_RUNTIMES.has(Updates.runtimeVersion ?? "")) return;
    const timer = setTimeout(() => {
      if (shown) return;
      shown = true;
      Alert.alert(t("update.available_title"), t("update.available_body"), [
        { text: t("update.later"), style: "cancel" },
        { text: t("update.update"), onPress: () => void Linking.openURL(storeListingUrl(Platform.OS)) },
      ]);
    }, 3_000);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the wording is read once, when the prompt opens
  }, []);
}
