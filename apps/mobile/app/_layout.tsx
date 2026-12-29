import { WidgetRefresher } from "@/components/widgets/WidgetRefresher";
import { AppDayTracker } from "@/components/review/AppDayTracker";
import "../global.css";
import "@/lib/quiet-native-gl-logs";
import "@/lib/app-foreground";
import "@/lib/install-analytics";
import { ScreenUseTracker } from "@/lib/screen-usage";
import "@/lib/meta-app-events";
import { DEVICE_MEMORY_GB, IS_LOW_MEMORY_DEVICE } from "@/lib/device-memory";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider, useNavigationContainerRef, useRootNavigationState, useRouter, type ErrorBoundaryProps } from "expo-router";
import * as Sentry from "@sentry/react-native";
import { deviceStore } from "@/lib/device-store";
import { OFFLINE_SETUP_PENDING_KEY } from "@/lib/offline/offline-setup";
import { StatusBar } from "expo-status-bar";
import { AppState, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useCalculationQueryReset } from "@vedic-patro/features/common";
import { ACCOUNT_QUERY_ROOTS } from "@vedic-patro/features/account";
import { setLanguage, tFor } from "@vedic-patro/i18n/runtime";
import { useLanguage } from "@vedic-patro/i18n/react";
import { getStoredLanguage } from "@/lib/language-storage";
import { light, mobileTypeScale, radius, space } from "@vedic-patro/design-tokens";
import { QueryClient, focusManager, onlineManager, useQueryClient, type QueryKey } from "@tanstack/react-query";
import NetInfo from "@react-native-community/netinfo";
import { ApiError, TimeoutError } from "@vedic-patro/api-client";
import { OfflineMissError } from "@/lib/offline/offline-http";
import { OfflineUnavailableError } from "@/lib/offline/offline-store";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import {
  deserializeQueryCache,
  queryCacheRestoreStats,
  queryCacheStorage,
  QUERY_CACHE_KEY,
  serializeQueryCache,
} from "@/lib/query-cache-storage";
import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { FiraCode_400Regular, FiraCode_700Bold } from "@expo-google-fonts/fira-code";
import { ADISHILA_VEDIC } from "@/lib/fonts";
import * as SplashScreen from "expo-splash-screen";
import { SplashIntro } from "@/components/branding/SplashIntro";
import { useEffect, useMemo, useRef, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useDuoEdge, useNavMode } from "@/lib/responsive";
import { AppSidebar } from "@/components/navigation/AppSidebar";
import { DuoRail } from "@/components/navigation/DuoRail";
import { AppOverlays } from "@/components/navigation/AppOverlays";
import { GlobalAudioBar } from "@/components/documents/GlobalAudioBar";
import { FullPlayerHost } from "@/components/documents/FullPlayerHost";
import { usePlaylistsSync } from "@vedic-patro/features/documents";
import { DocumentAudioHost } from "@/lib/documents/document-audio-session";
import { LocaleProvider } from "@/lib/i18n";
import { ThemeProvider, useTheme } from "@/lib/theme-context";
import { screenStatusBar } from "@/lib/status-bar";
import { AuthProvider, useAuth } from "@/lib/auth/AuthContext";
import { useWatchlistSync } from "@/lib/watchlist";
import { usePlacesSync } from "@/lib/places-sync";
import { BiometricLockProvider } from "@/lib/auth/BiometricLock";
import { OfflineDataProvider } from "@/lib/offline/OfflineDataContext";
import { NotificationsRuntime } from "@/components/notifications/NotificationsRuntime";
import { CalculationRemount } from "@/components/navigation/CalculationRemount";
import { PlaybackSession } from "@/lib/audio-session";
import "@/lib/notifications/background";
import { OnboardingScreen } from "@/components/onboarding/OnboardingScreen";
import { isOnboardingComplete } from "@/lib/onboarding-storage";
import { loadCalendarSystemPreference } from "@/lib/calendar-system-storage";
import { loadCalculationSystemPreference } from "@/lib/calculation-system-storage";
import { loadStoredLocation } from "@/lib/use-panchanga-location";
import { VedicPatroLoader } from "@/components/branding/VedicPatroLoader";
import { usePatroCapabilities } from "@/lib/use-patro-capabilities";
import { useAutoUpdate } from "@/lib/use-auto-update";
import { useStoreUpdatePrompt } from "@/lib/use-store-update-prompt";
import * as Updates from "expo-updates";
import { Observe, ObserveRoot } from "@/lib/observe";
import { BAR_ONLY_ROUTES, BarOnlyChrome, PAGE_CHROME_ROUTES, PageChrome } from "@/components/navigation/PageChrome";
import { useRailPageAnimation } from "@/components/panchanga/PanchangaSplitShell";
import { useDropPagesBehindTabs } from "@/lib/root-stack";
// Starts registering Android's SVG font aliases at launch (not waited for).
import "@/lib/svg-fonts";
// Loads the reader's 12 / 24-hour clock before the first times are drawn.
import "@/lib/clock-pref";

/** Deep links to a page (`/holidays`) still open over the tabs, so back always has somewhere to go. */
export const unstable_settings = { anchor: "(tabs)" };

/*
 * EAS Observe: startup timing (TTR is measured by `ObserveRoot.wrap` below, TTI by the
 * `markInteractive` call once the first screen is up), per-route timing through the Expo Router
 * integration, and unhandled JS errors as `exception` events — the closest thing to a crash
 * reason we get from TestFlight testers. Configured at module scope: the integration cannot be
 * switched on after a screen has mounted. Events are tagged with the update channel, so preview
 * (TestFlight) and production (store) read apart in the dashboard. Debug builds do not dispatch.
 */
/*
 * Sentry: crashes and JS errors with the file and line (source maps are uploaded by the EAS build
 * and update steps), the screen the user was on and their last taps. The DSN comes from the EAS
 * environment (`EXPO_PUBLIC_SENTRY_DSN`); with none set — or in development, or on the web — it
 * stays off. No personal data is attached.
 */
const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;
// Time-to-initial-display is off: its async RNSentry.getNewScreenTimeToDisplay call crashed the JS
// thread with EXC_BAD_ACCESS in RuntimeScheduler on iOS 27 (PATRO-1K). Screen-load timing is not worth a crash.
const sentryNavigation = Sentry.reactNavigationIntegration();
Sentry.init({
  dsn: SENTRY_DSN,
  enabled: Boolean(SENTRY_DSN) && !__DEV__ && Platform.OS !== "web",
  environment: Updates.channel || (__DEV__ ? "development" : "production"),
  sendDefaultPii: false,
  tracesSampleRate: 0.2,
  integrations: [sentryNavigation],
  // Every JS breadcrumb is handed to the native SDK on the main thread, which serialises the
  // whole breadcrumb list for watchdog-termination tracking each time. A start-up burst of
  // fetch/console breadcrumbs (two per request: the native "http" one and the JS "fetch" one)
  // froze an iPhone for 5-6 s (PATRO-12) and feeds the low-RAM Android ANRs. The native SDK
  // already records every request as "http", so the JS duplicates and console noise are dropped.
  maxBreadcrumbs: 30,
  beforeBreadcrumb(breadcrumb) {
    const category = breadcrumb.category ?? "";
    if (category === "console" || category === "fetch" || category === "xhr") return null;
    return breadcrumb;
  },
  // A phone with no signal cannot resolve the host. That is not a defect in the app (PATRO-J, PATRO-18).
  beforeSend(event) {
    const text = (event.exception?.values ?? []).map((value) => `${value.type ?? ""} ${value.value ?? ""}`).join("\n");
    if (/UnknownHostException|Unable to resolve host|Network request failed|fetch failed: |NetworkError Network error: /.test(text)) return null;
    return event;
  },
});
// iOS freezes the whole process while the app is inactive or in the background; on resume the hang
// tracker counted that pause as a main-thread hang (PATRO-Q: 20-115 s "hangs" with the main and JS
// threads idle in their run loops). Hangs are only tracked while the app is in front.
if (Platform.OS === "ios") {
  const trackHangsWhenActive = (state: string | null | undefined) => (state === "active" ? Sentry.resumeAppHangTracking() : Sentry.pauseAppHangTracking());
  trackHangsWhenActive(AppState.currentState);
  AppState.addEventListener("change", trackHangsWhenActive);
}
// Lets Sentry split ANRs and crashes by RAM tier, to see whether low-memory mode helps.
Sentry.setTag("low_memory_mode", IS_LOW_MEMORY_DEVICE ? "on" : "off");
if (DEVICE_MEMORY_GB !== null) Sentry.setTag("device_ram_gb", String(DEVICE_MEMORY_GB));

// expo-gl throws from its surface-created event when this JS runtime has no GL bindings yet (seen
// right as an OTA downloads, PATRO-16). Uncaught, that closes the app; the 3D scene just stays blank.
const reportGlobalError = ErrorUtils.getGlobalHandler();
ErrorUtils.setGlobalHandler((error: unknown, isFatal?: boolean) => {
  if ((error as { code?: string } | null)?.code === "ERR_GL_NOT_AVAILABLE") return;
  reportGlobalError(error, isFatal);
});

Observe.configure({
  environment: Updates.channel || (__DEV__ ? "development" : "production"),
  integrations: {
    "expo-router": {
      // Route params that can carry personal data stay on the device.
      filteredParams: ["token", "profileId", "email", "name", "dob", "birthDate", "birthTime", "lat", "lon"],
    },
  },
});

SplashScreen.preventAutoHideAsync().catch(() => {
  /* Expo Go / hot reload may not register a native splash view controller. */
});

// Kept well past staleTime so a query survives long enough to be persisted
// and read back offline after the app is closed and reopened.
const QUERY_GC_TIME = 1000 * 60 * 60 * 24 * 7;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Almost everything here is keyed by date + place (panchanga, calendar,
      // festivals, documents) and does not change once computed, so a query is
      // reused for an hour instead of being refetched every time a screen
      // remounts. Account data (profiles) sets its own shorter staleTime.
      staleTime: 60 * 60_000,
      gcTime: QUERY_GC_TIME,
      // Two retries with the default backoff (1 s, 2 s) kept a failed screen on its
      // loader for 3+ s before showing the error or the offline copy.
      retry: (failureCount, error) => failureCount < 1 && isWorthRetrying(error),
      // Jittered: when the server sheds load (503), thousands of phones must not
      // all come back in the same instant.
      retryDelay: () => 800 + Math.random() * 1700,
    },
  },
});

// React Native has no window focus or online events. Without these, a query that failed while the
// phone was offline or the API was down (the home news, festivals, forex) stayed failed and hidden
// until the app was restarted; now it is asked again when the app comes back or the network does.
focusManager.setEventListener((handleFocus) => {
  const sub = AppState.addEventListener("change", (state) => handleFocus(state === "active"));
  return () => sub.remove();
});
onlineManager.setEventListener((setOnline) => NetInfo.addEventListener((state) => setOnline(state.isConnected !== false)));

/**
 * Queries `shouldPersistQuery` keeps out of the offline cache gain nothing from the 7-day gcTime
 * (that only exists so a query lives long enough to be saved), yet it kept every one in memory
 * for the whole session: the 1.6 MB bhava reference, a ~120 KB at-time panchanga per scrub
 * position, each year wheel, every full month. Once no screen uses them they now go after a few
 * minutes (sooner on low-memory phones), and come back from the edge cache or the offline store.
 */
const UNPERSISTED_GC_TIME = IS_LOW_MEMORY_DEVICE ? 2 * 60_000 : 15 * 60_000;
for (const key of [["month"], ["panchanga", "month"], ["panchanga", "year-wheel"], ["panchanga", "at-time"], ["bhava-reference"]]) {
  queryClient.setQueryDefaults(key, { gcTime: UNPERSISTED_GC_TIME });
}

/**
 * One retry helps a dropped connection; it only doubles the wait for a timeout
 * on a weak signal (another 45 s on the loader), for an answer the server gave
 * on purpose (4xx: unsupported year, bad date), or for data that is simply not
 * downloaded while offline.
 */
function isWorthRetrying(error: Error): boolean {
  if (error instanceof TimeoutError || error instanceof OfflineMissError || error instanceof OfflineUnavailableError) {
    return false;
  }
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
  return true;
}

/**
 * Bump when the shape of what the persisted query cache holds changes. 2: the
 * calendar system became independent of the language, so the same era is cached
 * in both languages (month / day keys carry the language); a Nepali payload
 * saved before must not be shown under English. 3: the उ/द ayana mark moved to the
 * real solstices, so days saved before carry the Makar Sankranti mark. account-off-disk: account
 * data and birth charts are no longer written, so files that still hold them are dropped whole.
 */
const QUERY_CACHE_BUSTER = "account-off-disk-1";

/**
 * The shared month query's key names the era but not the language, so on a language
 * switch its cached months (stamped with the other language) are refetched.
 */
function LanguageQueryRefresh() {
  const lang = useLanguage();
  const queryClient = useQueryClient();
  const previous = useRef(lang);
  useEffect(() => {
    if (previous.current === lang) return;
    previous.current = lang;
    void queryClient.invalidateQueries({
      predicate: (query) => query.queryKey[0] === "panchanga" && query.queryKey[1] === "month",
    });
  }, [lang, queryClient]);
  return null;
}

/**
 * Drik, the Surya Siddhanta and drik's ayanamsha give different days, so on a switch
 * every cached response is dropped and the screens on show fetch again in the new system.
 * Query keys also name the system so a restored offline cache cannot mix them.
 */
function CalculationSystemQueryReset() {
  useCalculationQueryReset();
  return null;
}

/** JS start, for the one-line cache-restore timing logged after restore. */
const JS_START = Date.now();

function logQueryCacheRestore() {
  const { bytes, readMs, parseMs } = queryCacheRestoreStats;
  console.info(
    `[query-cache] restored ${Math.round(bytes / 1024)} KB, ${queryClient.getQueryCache().getAll().length} queries — ` +
      `read ${readMs} ms, parse ${parseMs} ms, ready ${Date.now() - JS_START} ms after JS start`,
  );
}

const asyncStoragePersister = createAsyncStoragePersister({
  // A file on iOS/Android — AsyncStorage rows over ~2 MB are unreadable on Android.
  storage: queryCacheStorage,
  key: QUERY_CACHE_KEY,
  serialize: serializeQueryCache,
  deserialize: deserializeQueryCache,
  // Serializing the whole cache runs on the JS thread; batch writes while browsing (every 3 s showed up as a
  // hitch in a scroll on Android).
  throttleTime: 10_000,
});

// The bulk BS-year/month calendar payloads have their own dedicated, much more
// storage-efficient offline store (lib/offline/offline-store.ts, backed by
// SQLite) — keep them out of this general-purpose persister so it stays small
// and fast for everything else the user has recently viewed (a day's
// panchanga, gochar, rashifal, festivals, holidays…).
/** Answers worked out from someone's birth moment and place (they carry it in their key and body). */
const BIRTH_CHART_ROOTS: ReadonlySet<string> = new Set(["kundali", "dasha", "shadbala"]);

function shouldPersistQuery(query: { queryKey: QueryKey; state: { status: string } }): boolean {
  // Only settled data: a pending query is dehydrated with a promise that cannot be saved,
  // and restoring it fails with "promise.then is not a function" (the whole cache is then discarded).
  if (query.state.status !== "success") return false;
  const [scope, sub] = query.queryKey;
  // Months: the browse page keys them ["month", …], the home grid and abhijit ["panchanga", "month", …].
  // Both come back from the device's result store (or the offline store) without this cache.
  if (scope === "month" || (scope === "panchanga" && sub === "month")) return false;
  // An account's data (events and the secret calendar-feed link, birth profiles, personal rashifal,
  // family trees) and birth charts are private: never written to the plain disk cache.
  if (typeof scope === "string" && (ACCOUNT_QUERY_ROOTS.has(scope) || BIRTH_CHART_ROOTS.has(scope))) return false;
  if (scope === "panchanga" && sub === "year-wheel") return false;
  // The kundali bhava reference is 1.6 MB of fixed text and each at-time panchanga
  // ~120 KB for one instant: together they were 80% of a 2 MB cache that is read
  // back before the first screen shows and rewritten every few seconds while browsing.
  // Both come back from the edge cache quickly.
  if (scope === "bhava-reference") return false;
  if (scope === "panchanga" && sub === "at-time") return false;
  return true;
}

function ThemedStatusBar() {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? "light" : "dark"} />;
}

/* Keyed by face name (each file's PostScript name), not by the weight constants, which now point a step
   heavier (lib/fonts.ts): a constant must still load the file it names. */
const RUNTIME_NOTO_FONTS = {
  "NotoSansDevanagariSemiCondensed-Medium": require("../assets/fonts/NotoSansDevanagariSemiCondensed-Medium.ttf"),
  "NotoSansDevanagariSemiCondensed-SemiBold": require("../assets/fonts/NotoSansDevanagariSemiCondensed-SemiBold.ttf"),
  "NotoSansDevanagariSemiCondensed-Bold": require("../assets/fonts/NotoSansDevanagariSemiCondensed-Bold.ttf"),
};

/* Expo Go and web load the Noto weights while the app runs. The screens mount under the splash before
   that finishes, and iOS keeps the fallback face on text laid out then: home's text stayed light until
   it remounted. Remount the stack once those fonts are in (still under the splash). Builds register
   the fonts at launch, so there the stack mounts once. */
/** A font that fails or never answers must not keep the loader up: past this the app opens in the system font. */
const FONT_WAIT_MS = 5_000;

const NOTO_LOADS_AT_RUNTIME = Platform.OS === "web" || Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

function RootLayout() {
  // Store and TestFlight builds: updates are checked in the background (never holding the splash) and
  // open on the next launch or a long return to the foreground (lib/use-auto-update.ts).
  useAutoUpdate();
  // A build older than the store's current release is asked to update (lib/use-store-update-prompt.ts).
  useStoreUpdatePrompt();
  const navigationRef = useNavigationContainerRef();
  useEffect(() => {
    if (navigationRef) sentryNavigation.registerNavigationContainer(navigationRef);
  }, [navigationRef]);
  const [fontsDone, fontError] = useFonts({
    /* Noto (semi-condensed, see assets/fonts/README.md) is built into the iOS and Android apps by the
       expo-font plugin and registered by the OS at launch. Registered here at runtime instead, the
       weights could drop back to regular after the app reloaded into an update. Web loads them, and so
       does Expo Go, which has none of the build's fonts: there every Noto name was unknown and iOS drew
       the system font at one weight, so no text looked bold. */
    ...(NOTO_LOADS_AT_RUNTIME ? RUNTIME_NOTO_FONTS : {}),
    ...Ionicons.font,
  });
  // Mantra text (below the grid) and the kundali's mono figures: loaded beside, never holding the
  // splash. Text drawn before they land uses the system face for those first frames.
  useFonts({
    [ADISHILA_VEDIC]: require("../assets/fonts/AdishilaVedic-Regular.ttf"),
    FiraCode_400Regular,
    FiraCode_700Bold,
  });
  const [fontWaitOver, setFontWaitOver] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setFontWaitOver(true), FONT_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (fontError) Sentry.captureException(fontError);
  }, [fontError]);
  const loaded = fontsDone || fontError != null || fontWaitOver;

  // "checking" until we know whether this install has been through onboarding
  // (theme/language/calendar/offline-or-online) — resolved once, before the
  // splash screen hides, so the very first thing shown is either onboarding
  // or the real app, never a flash of one then the other.
  const [onboarded, setOnboarded] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    // The saved place is read here too, so the first screen fetches it rather than Kathmandu.
    // The saved language is applied here too (not only by LocaleProvider after the first render), so
    // the first month/day requests are already asked in it. The calendar system loads beside it —
    // the two are stored apart, and the calendar migration reads the saved language.
    const restoreLanguage = getStoredLanguage().then((stored) => (stored ? setLanguage(stored) : undefined));
    Promise.all([
      isOnboardingComplete(),
      loadCalendarSystemPreference(),
      loadCalculationSystemPreference(),
      loadStoredLocation(),
      restoreLanguage.catch(() => undefined),
    ])
      // A preference that fails to load keeps its default; the app still opens.
      .then(([done]) => done, () => isOnboardingComplete())
      .then((done) => {
        if (active) setOnboarded((was) => was ?? done);
      });
    // A keychain read can hang (an iPhone not yet unlocked since boot): open on the defaults rather
    // than hold the splash for ever. Onboarding is skipped then; its choices all have defaults.
    const stuck = setTimeout(() => active && setOnboarded((was) => was ?? true), 4000);
    return () => {
      active = false;
      clearTimeout(stuck);
    };
  }, []);

  // Web: the Google Noto stylesheet styles html/body and any text that doesn't
  // pin a family. Hold the splash until it's loaded too, so text never swaps
  // from the fallback face (a visible size jump) after first paint.
  const [webFontReady, setWebFontReady] = useState(Platform.OS !== "web");
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined" || !document.fonts) {
      setWebFontReady(true);
      return;
    }
    let active = true;
    const done = () => active && setWebFontReady(true);
    const timeout = setTimeout(done, 3000);
    Promise.all([
      document.fonts.load('400 16px "Noto Sans Devanagari"', /* copy-ok */ "अआक"),
      document.fonts.load('700 16px "Noto Sans Devanagari"', /* copy-ok */ "अआक"),
    ])
      .then(done, done);
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, []);

  // Android's SVG font aliases (lib/svg-fonts.ts) load in the background: the splash no longer
  // waits for them (up to 2.5 s). SVG labels read the alias at render time, so a chart drawn before
  // they land uses the real font names for those first draws and the aliases from the next one.
  const ready = loaded && onboarded !== null && webFontReady;

  useEffect(() => {
    if (!ready) return;
    if (Platform.OS === "web") {
      window.__hideVedicPatroBootSplash?.();
    }
    /* The native splash is hidden by SplashIntro once its first frame is up, not here. */
    /* App-level TTI: fonts, the onboarding check and the saved place are in, and the
       splash is going — the first screen (home or onboarding) is usable from here. */
    Observe.markInteractive({ params: { onboarded: onboarded === true } });
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <GestureHandlerRootView style={{ flex: 1 }} className="flex-1 bg-background">
      <SafeAreaProvider>
        <ThemeProvider>
          <LocaleProvider>
            <PersistQueryClientProvider
              client={queryClient}
              persistOptions={{
                persister: asyncStoragePersister,
                maxAge: QUERY_GC_TIME,
                dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
                buster: QUERY_CACHE_BUSTER,
              }}
              onSuccess={logQueryCacheRestore}
            >
              <LanguageQueryRefresh />
              {/* Not before onboarding: it computes months of panchanga, which froze the language screen. */}
              {onboarded ? <WidgetRefresher /> : null}
              <AppDayTracker />
              <CalculationSystemQueryReset />
              <OfflineDataProvider>
                <AuthProvider>
                  <WatchlistSync />
                  <BiometricLockProvider>
                    <RootShell ready={ready} fontsLoaded={loaded} onboarded={onboarded} onOnboarded={() => setOnboarded(true)} />
                  </BiometricLockProvider>
                </AuthProvider>
              </OfflineDataProvider>
            </PersistQueryClientProvider>
          </LocaleProvider>
        </ThemeProvider>
      </SafeAreaProvider>
      <SplashIntro ready={ready} />
    </GestureHandlerRootView>
  );
}

function RootShell({
  ready,
  fontsLoaded,
  onboarded,
  onOnboarded,
}: {
  ready: boolean;
  fontsLoaded: boolean;
  onboarded: boolean | null;
  onOnboarded: () => void;
}) {
  const { colors, isDark } = useTheme();
  const railFade = useRailPageAnimation();
  // iPad and tablets: the fixed sidebar or rail sits beside the pages (lib/responsive.ts navModeFor).
  const navMode = useNavMode();
  const duoEdge = useDuoEdge();
  // Native headers take their light/dark style and tint from the navigation
  // theme — expo-router's own copy, not @react-navigation/native's. Without one they stay on the light
  // default, so in dark mode the toolbar buttons were light glass with dark icons.
  const navigationTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.background,
        card: colors.background,
        text: colors.foreground,
        border: colors.border,
      },
    };
  }, [isDark, colors]);
  usePatroCapabilities();
  const router = useRouter();
  const navState = useRootNavigationState();
  useDropPagesBehindTabs();

  // Someone who chose "offline" at onboarding lands on the Offline Data screen
  // once, to pick their years and see the size before anything downloads.
  useEffect(() => {
    if (!ready || onboarded !== true || !navState?.key) return;
    let active = true;
    void deviceStore.get<boolean>(OFFLINE_SETUP_PENDING_KEY).then(async (pending) => {
      if (!active || !pending) return;
      await deviceStore.set(OFFLINE_SETUP_PENDING_KEY, false);
      router.push("/account/offline-data");
    });
    return () => {
      active = false;
    };
  }, [ready, onboarded, navState?.key, router]);

  return (
    <NavigationThemeProvider value={navigationTheme}>
      {/* The pages mount only once onboarding is known to be done: mounted under the splash on a new
          install, home started computing months of panchanga and kept the JS thread busy for seconds
          after the language screen replaced it, so its taps did nothing. */}
      {onboarded !== true ? (
        ready && onboarded === false ? <OnboardingScreen onComplete={onOnboarded} /> : null
      ) : (
        <View style={styles.navRow}>
        {navMode === "sidebar" || navMode === "rail" ? <AppSidebar mode={navMode} /> : null}
        {duoEdge?.side === "left" ? <DuoRail /> : null}
        <View style={styles.navPages}>
        <Stack
          key={NOTO_LOADS_AT_RUNTIME && !fontsLoaded ? "fonts-loading" : "fonts-ready"}
          screenOptions={{
            headerShown: false,
            // Pages push in with the platform's own slide and swipe back from anywhere on the
            // screen, finger-tracked. A wide layout (the sidebar rail stays put) and Reduce
            // Motion fade instead.
            animation: "default",
            fullScreenGestureEnabled: true,
            gestureEnabled: true,
            freezeOnBlur: true,
            // iOS takes the clock and battery colour from each page, not from <StatusBar>: without this a
            // phone in dark mode shows white icons over the app's light theme.
            ...screenStatusBar(isDark ? "light" : "dark"),
            ...(railFade ?? {}),
            contentStyle: { backgroundColor: colors.background },
          }}
          screenLayout={({ route, children }) => {
            // The tabs rebuild their own scenes on a calculation switch (app/(tabs)/_layout.tsx);
            // rebuilding the tab navigator here would forget which tab was open.
            const page = route.name === "(tabs)" ? children : <CalculationRemount>{children}</CalculationRemount>;
            return PAGE_CHROME_ROUTES.has(route.name) ? (
              <PageChrome routeName={route.name}>{page}</PageChrome>
            ) : BAR_ONLY_ROUTES.has(route.name) ? (
              <BarOnlyChrome>{page}</BarOnlyChrome>
            ) : (
              page
            );
          }}
        >
          {/* The tabs are the base of the stack and there is only ever one of them: a link to a
              tab page from a pushed page brings this instance back instead of stacking a copy. */}
          <Stack.Screen name="(tabs)" dangerouslySingular options={{ gestureEnabled: false }} />
          {/* A sideways swipe on weather changes place; a full-screen swipe-back would steal it. */}
          <Stack.Screen name="weather" options={{ gestureEnabled: false, ...screenStatusBar("light") }} />
          {/* Rashifal's wheel turns with a sideways drag: swipe-back only from the screen edge. */}
          <Stack.Screen name="rashifal" options={{ fullScreenGestureEnabled: false }} />
          {/* A saved place swipes left for edit / delete: the full-screen back pan would claim that drag. */}
          <Stack.Screen name="places" options={{ fullScreenGestureEnabled: false }} />
          {/* Outside pages slide up like Facebook's link view; a sideways swipe is the page's own back. */}
          <Stack.Screen name="reader" options={{ animation: "slide_from_bottom", gestureEnabled: false }} />
          {/* aakash-gochar zooms out of its home card natively on iOS 18+ (Link.AppleZoom); elsewhere a normal push. */}
        </Stack>
        {ready && onboarded ? <GlobalAudioBar /> : null}
        </View>
        {duoEdge?.side === "right" ? <DuoRail /> : null}
        </View>
      )}
      {ready && onboarded ? <AppOverlays /> : null}
      {ready && onboarded ? <FullPlayerHost /> : null}
      {/* A document's recording plays on across pages; the mini player shows it everywhere else. */}
      {ready ? <DocumentAudioHost /> : null}
      {ready && onboarded ? <NotificationsRuntime /> : null}
      {ready ? <PlaybackSession /> : null}
      {ready && onboarded ? <ScreenUseTracker /> : null}
      {ready ? <ThemedStatusBar /> : null}
      {!ready ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.fontGate,
            { backgroundColor: colors.background, pointerEvents: "none" },
          ]}
        >
          <VedicPatroLoader />
        </View>
      ) : null}
    </NavigationThemeProvider>
  );
}

export default Sentry.wrap(ObserveRoot.wrap(RootLayout));

/**
 * A screen that throws while rendering lands here instead of closing the app (what a release
 * build does with an uncaught render error). Render errors never reach Observe's global
 * handler, so this reports them itself — with the message and stack, which is what tells us
 * why a page "crashed" for a TestFlight tester. Drawn outside the providers, so it uses plain
 * colours and the runtime translator.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    Observe.reportError(error);
    Sentry.captureException(error);
  }, [error]);
  return (
    <View style={styles.errorRoot}>
      <Text style={styles.errorText}>{tFor(undefined, "common.route_error_body")}</Text>
      <Pressable accessibilityRole="button" onPress={() => void retry()} style={styles.errorButton}>
        <Text style={styles.errorButtonText}>{tFor(undefined, "common.reload")}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  navRow: { flex: 1, flexDirection: "row" },
  navPages: { flex: 1, minWidth: 0 },
  fontGate: {
    alignItems: "center",
    justifyContent: "center",
  },
  errorRoot: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.lg, padding: space["2xl"], backgroundColor: light.background },
  errorText: { fontSize: mobileTypeScale.base.size, lineHeight: mobileTypeScale.base.lineHeight, color: light.foreground, textAlign: "center" },
  errorButton: { borderRadius: radius.xl, backgroundColor: light.secondary, paddingHorizontal: space.xl, paddingVertical: space.md },
  errorButtonText: { fontSize: mobileTypeScale.base.size, fontWeight: "700", color: light.secondaryForeground },
});

/** Keeps the market watchlist and the saved places on the signed-in account (lib/watchlist.ts, lib/places-sync.ts). */
function WatchlistSync() {
  const account = useAuth().user?.id ?? null;
  useWatchlistSync(account);
  usePlaylistsSync(account);
  usePlacesSync(account);
  return null;
}
