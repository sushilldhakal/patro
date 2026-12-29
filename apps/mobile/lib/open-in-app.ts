import { Linking, NativeModules, Platform, TurboModuleRegistry } from "react-native";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { readerAllows } from "@vedic-patro/domain/links/reader-hosts";

/**
 * The installed build has react-native-webview. OTA updates also reach older builds without
 * it, and opening the reader there would crash, so those keep the system browser sheet.
 */
// The web build has no native module registry (and no webview): links open in a new tab there.
export const HAS_WEBVIEW =
  Platform.OS !== "web" && !!(TurboModuleRegistry.get("RNCWebViewModule") ?? NativeModules.RNCWebViewModule);

/**
 * Opens a link inside the app (app/reader.tsx, our own header like Facebook's link view);
 * `source` (the outlet's name) shows under the address until the page's title loads. Only the
 * listed https sites open there; any other link opens in the system browser sheet.
 */
export function openInApp(url: string, source?: string): void {
  if (HAS_WEBVIEW && readerAllows(url)) {
    router.push({ pathname: "/reader", params: { url, ...(source ? { source } : {}) } });
    return;
  }
  WebBrowser.openBrowserAsync(url, {
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
    enableBarCollapsing: true,
  }).catch(() => Linking.openURL(url).catch(() => {}));
}
