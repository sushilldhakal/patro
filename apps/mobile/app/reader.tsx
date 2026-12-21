import { useEffect, useRef, useState } from "react";
import { BackHandler, Linking, Platform, Pressable, Share, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView as RNWebView } from "react-native-webview";
import * as WebBrowser from "expo-web-browser";
import { readerAllows } from "@vedic-patro/domain/links/reader-hosts";

/** The package declares `WebView<P = undefined>`, which leaves its props `never`; `object` adds nothing to them. */
const WebView = RNWebView<object>;
type WebView = RNWebView<object>;
import { Sheet } from "@vedic-patro/ui";
import { __iconNode as XNode } from "lucide-react/dist/esm/icons/x.mjs";
import { __iconNode as LockNode } from "lucide-react/dist/esm/icons/lock.mjs";
import { __iconNode as EllipsisNode } from "lucide-react/dist/esm/icons/ellipsis.mjs";
import { __iconNode as RotateCwNode } from "lucide-react/dist/esm/icons/rotate-cw.mjs";
import { __iconNode as ShareNode } from "lucide-react/dist/esm/icons/share.mjs";
import { __iconNode as GlobeNode } from "lucide-react/dist/esm/icons/globe.mjs";
import { __iconNode as ChevronLeftNode } from "lucide-react/dist/esm/icons/chevron-left.mjs";
import { __iconNode as ChevronRightNode } from "lucide-react/dist/esm/icons/chevron-right.mjs";
import {
  LucideNative,
  type LucideIconNode,
} from "@/components/icons/LucideNative";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { useThemeColors } from "@/lib/theme-context";

/** The package's props type also merges the Windows props, which collapses to `never` against React Native 0.88's types. */

/**
 * An outside page (a news article, or any link later) inside the app, the way Facebook opens
 * links: close on the left, lock + the site's address with the page title under it in the middle,
 * a menu on the right, a thin loading bar, and back / forward / share / reload along the bottom.
 * Only the listed https sites (READER_SITES) load here, so a link to /reader cannot dress another
 * page up as the app: another https page opens in the system browser, which shows its real
 * address, and only when the reader taps it. Other schemes (tel:, mailto:, app links) open only on
 * a tap on iOS; Android cannot tell a tap from a redirect, so it never opens them from here.
 */
export default function ReaderScreen() {
  const params = useLocalSearchParams<{ url?: string; source?: string }>();
  const start = String(params.url ?? "");
  const allowed = readerAllows(start);
  const { t } = useLocale();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const web = useRef<WebView>(null);
  const [page, setPage] = useState({
    url: start,
    title: "",
    secure: allowed,
    back: false,
    forward: false,
  });
  const [progress, setProgress] = useState(0);
  const [menu, setMenu] = useState(false);
  const host = hostOf(page.url);
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const share = () => void Share.share(Platform.OS === "ios" ? { url: page.url } : { message: page.url });

  // A link here to any other site: the system browser (https only), never our chrome.
  useEffect(() => {
    if (allowed) return;
    if (/^https:/i.test(start)) void WebBrowser.openBrowserAsync(start).catch(() => {});
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, [allowed, start, router]);

  // Android's back key walks the page's own history first, then closes the reader.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!page.back) return false;
      web.current?.goBack();
      return true;
    });
    return () => sub.remove();
  }, [page.back]);

  const actions: { label: string; icon: LucideIconNode; run: () => void }[] = [
    { label: t("reader.reload"), icon: RotateCwNode, run: () => web.current?.reload() },
    { label: t("reader.open_browser"), icon: GlobeNode, run: () => void Linking.openURL(page.url).catch(() => {}) },
  ];

  return (
    <View className="flex-1 bg-background">
      <View className="border-b border-border bg-background" style={{ paddingTop: insets.top }}>
        <View className="h-14 flex-row items-center gap-2 px-1">
          <BarButton icon={XNode} label={t("common.close")} onPress={close} />
          <View className="flex-1 items-center">
            <View className="flex-row items-center gap-1">
              {page.secure ? (
                <LucideNative node={LockNode} size={13} color={colors.foreground} strokeWidth={2.4} />
              ) : null}
              <Text className="text-base font-semibold text-foreground" numberOfLines={1}>
                {host}
              </Text>
            </View>
            <Text className="text-sm text-muted-foreground" numberOfLines={1}>
              {page.title || params.source || " "}
            </Text>
          </View>
          <BarButton icon={EllipsisNode} label={t("reader.menu")} onPress={() => setMenu(true)} />
        </View>
        {progress > 0 && progress < 1 ? (
          <View className="h-0.5" style={{ width: `${progress * 100}%`, backgroundColor: colors.primary }} />
        ) : (
          <View className="h-0.5" />
        )}
      </View>
      {allowed ? (
        <WebView
          ref={web}
          source={{ uri: start }}
          style={{ flex: 1, backgroundColor: colors.background }}
          allowsBackForwardNavigationGestures
          allowsInlineMediaPlayback
          pullToRefreshEnabled
          setSupportMultipleWindows={false}
          onLoadProgress={(e) => setProgress(e.nativeEvent.progress)}
          onNavigationStateChange={(s) =>
            setPage({
              url: s.url,
              title: s.title && s.title !== s.url ? s.title : "",
              secure: s.url.startsWith("https:"),
              back: s.canGoBack,
              forward: s.canGoForward,
            })
          }
          // Every address goes to the check below: the default list hands any non-http scheme to the
          // system before onShouldStartLoadWithRequest runs, from frames and redirects as well.
          originWhitelist={["*"]}
          allowFileAccess={false}
          mixedContentMode="never"
          javaScriptCanOpenWindowsAutomatically={false}
          onShouldStartLoadWithRequest={(r) => {
            if (/^(about|blob):/i.test(r.url)) return true;
            // data: only inside a frame: a whole page from one has no site to show, so it could pose as any.
            if (/^data:/i.test(r.url)) return r.isTopFrame === false;
            // Ads and embeds in frames load as before; a frame never opens anything outside.
            if (r.isTopFrame === false) return /^https?:/i.test(r.url);
            if (readerAllows(r.url)) return true;
            // Leaving the listed sites, or the web: only on the reader's own tap (iOS tells taps apart).
            const tapped = Platform.OS === "ios" && r.navigationType === "click";
            if (tapped && /^https:/i.test(r.url)) void WebBrowser.openBrowserAsync(r.url).catch(() => {});
            else if (tapped && /^(tel|mailto|sms):/i.test(r.url)) void Linking.openURL(r.url).catch(() => {});
            return false;
          }}
        />
      ) : (
        <View className="flex-1" />
      )}
      <View
        className="flex-row items-center justify-around border-t border-border bg-background pt-1"
        style={{ paddingBottom: Math.max(insets.bottom, 8) }}
      >
        <BarButton icon={ChevronLeftNode} label={t("reader.back")} onPress={() => web.current?.goBack()} disabled={!page.back} />
        <BarButton icon={ChevronRightNode} label={t("reader.forward")} onPress={() => web.current?.goForward()} disabled={!page.forward} />
        <BarButton icon={ShareNode} label={t("reader.share")} onPress={share} />
        <BarButton icon={RotateCwNode} label={t("reader.reload")} onPress={() => web.current?.reload()} />
      </View>
      <Sheet open={menu} onClose={() => setMenu(false)} title={host} closeLabel={t("common.close")}>
        <View className="gap-1 pb-2">
          {actions.map((a) => (
            <Pressable
              key={a.label}
              onPress={() => {
                setMenu(false);
                a.run();
              }}
              accessibilityRole="button"
              className="flex-row items-center gap-3 rounded-2xl px-3 py-3.5 active:bg-muted"
            >
              <LucideNative node={a.icon} size={20} color={colors.foreground} strokeWidth={2} />
              <Text className="text-base text-foreground">{a.label}</Text>
            </Pressable>
          ))}
        </View>
      </Sheet>
    </View>
  );
}

/** A plain icon key, as in Facebook's link view (no chip behind it). */
function BarButton({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: LucideIconNode;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={6}
      className="size-12 items-center justify-center active:opacity-60"
      style={{ opacity: disabled ? 0.35 : 1 }}
    >
      <LucideNative node={icon} size={26} color={colors.foreground} strokeWidth={2} />
    </Pressable>
  );
}

function hostOf(url: string): string {
  const m = /^[a-z]+:\/\/([^/?#]+)/i.exec(url);
  return (m?.[1] ?? url).replace(/^www\./, "");
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
