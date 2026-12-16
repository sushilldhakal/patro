import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
  useRouterState,
  type RouterHistory,
} from "@tanstack/react-router";
import { Header } from "./components/Header";
import { MobileBottomNav } from "./components/MobileBottomNav";
import { DocumentMiniPlayer } from "./components/documents/DocumentMiniPlayer";
import { DocumentAudioHost } from "./components/documents/DocumentAudioHost";
import { DocumentFullPlayer } from "./components/documents/DocumentFullPlayer";
import { AnalyticsTracker } from "./components/AnalyticsTracker";
import { RouteSeo } from "./components/seo/RouteSeo";
import { SiteFooter } from "./components/SiteFooter";
import { SkyApproximateNotice } from "@vedic-patro/ui/kit/shell";
import { PanchangaShellLayout } from "./components/panchanga/PanchangaShellLayout";
import { PanchangaLocationProvider } from "./components/panchanga/use-panchanga-location";
import { Home } from "./pages/Home";
import { lazyRoute } from "./lib/lazy-route";
import { RouteHeading } from "./components/seo/RouteHeading";
import { RouteLoadingProvider } from "./lib/route-loading";
import { PANCHANGA_SHELL_PATHS as PANCHANGA_SHELL_PATHS_CANONICAL } from "@vedic-patro/domain/panchanga/panchanga-shell-paths";
import {
  validateAbhijitSearch,
  validateDainikKrantiSearch,
  validateElementPageSearch,
  validateGrahaDaySearch,
  validateLocationSearch,
  validatePanchangaSearch,
  validatePanchangaYearSearch,
  validatePatroMonthBrowseSearch,
  validatePatroYearBrowseSearch,
  validateHolidaysSearch,
} from "./lib/url-state";
import { validateDocumentDetailSearch, validateDocumentsListSearch, validateVedaVerseDetailSearch } from "./lib/documents-api";
import { tFor } from "@vedic-patro/i18n/runtime";
import { NotFoundPage } from "./components/NotFoundPage";

const Panchanga = lazyRoute(() => import("./pages/Panchanga"), "Panchanga");
const PanchangaOgPreview = lazyRoute(() => import("./pages/PanchangaOgPreview"), "PanchangaOgPreview");
const PanchangaWallpaper = lazyRoute(() => import("./pages/PanchangaWallpaper"), "PanchangaWallpaper");
const PanchangaYear = lazyRoute(() => import("./pages/PanchangaYear"), "PanchangaYear");
const AvakahadaChakra = lazyRoute(() => import("./pages/AvakahadaChakra"), "AvakahadaChakra");
const DainikKranti = lazyRoute(() => import("./pages/DainikKranti"), "DainikKranti");
const ShantiVidhi = lazyRoute(() => import("./pages/ShantiVidhi"), "ShantiVidhi");
const Converter = lazyRoute(() => import("./pages/Converter"), "Converter");
const Holidays = lazyRoute(() => import("./pages/Holidays"), "Holidays");
const Ritu = lazyRoute(() => import("./pages/Ritu"), "Ritu");
const BrahmaMana = lazyRoute(() => import("./pages/BrahmaMana"), "BrahmaMana");
const Weather = lazyRoute(() => import("./pages/Weather"), "Weather");
const News = lazyRoute(() => import("./pages/News"), "News");
const Kundali = lazyRoute(() => import("./pages/Kundali"), "Kundali");
const KundaliDetail = lazyRoute(() => import("./pages/KundaliDetail"), "KundaliDetail");
const KundaliMilan = lazyRoute(() => import("./pages/KundaliMilan"), "KundaliMilan");
const Rashifal = lazyRoute(() => import("./pages/Rashifal"), "Rashifal");
const Banshabali = lazyRoute(() => import("./pages/Banshabali"), "Banshabali");
const BanshabaliTree = lazyRoute(() => import("./pages/Banshabali"), "BanshabaliTree");
const BanshabaliJoin = lazyRoute(() => import("./pages/Banshabali"), "BanshabaliJoin");
const Vastu = lazyRoute(() => import("./pages/Vastu"), "Vastu");
const Yantra = lazyRoute(() => import("./pages/Yantra"), "Yantra");
const YantraGuide = lazyRoute(() => import("./pages/YantraGuide"), "YantraGuide");
const YantraGroup = lazyRoute(() => import("./pages/YantraGroup"), "YantraGroup");
const More = lazyRoute(() => import("./pages/More"), "More");
const Hub = lazyRoute(() => import("./pages/Hub"), "Hub");
const Documents = lazyRoute(() => import("./pages/Documents"), "Documents");
const DocumentDetail = lazyRoute(() => import("./pages/DocumentDetail"), "DocumentDetail");
const VedaVerseDetail = lazyRoute(() => import("./pages/VedaVerseDetail"), "VedaVerseDetail");
const DocumentChapterDetail = lazyRoute(
  () => import("./pages/DocumentChapterDetail"),
  "DocumentChapterDetail",
);
const Learn = lazyRoute(() => import("./pages/Learn"), "Learn");
const LearnArticle = lazyRoute(() => import("./pages/LearnArticle"), "LearnArticle");
const SunTimesYear = lazyRoute(() => import("./pages/SunTimesYear"), "SunTimesYear");
const AbhijitMuhurta = lazyRoute(() => import("./pages/AbhijitMuhurta"), "AbhijitMuhurta");
const PanchakPatro = lazyRoute(() => import("./pages/PanchakPatro"), "PanchakPatro");
const AdhikMaas = lazyRoute(() => import("./pages/AdhikMaas"), "AdhikMaas");
const ElementPage = lazyRoute(() => import("./pages/ElementPage"), "ElementPage");
const Gochar = lazyRoute(() => import("./pages/Gochar"), "Gochar");
const AakashGochar = lazyRoute(() => import("./pages/AakashGochar"), "AakashGochar");
const GrahaAsta = lazyRoute(() => import("./pages/GrahaAsta"), "GrahaAsta");
const GrahaVakri = lazyRoute(() => import("./pages/GrahaVakri"), "GrahaVakri");
const SuryaGrahan = lazyRoute(() => import("./pages/EclipsePage"), "SuryaGrahan");
const ChandraGrahan = lazyRoute(() => import("./pages/EclipsePage"), "ChandraGrahan");
const SaitPage = lazyRoute(() => import("./pages/SaitPage"), "SaitPage");
const MarriageSait = lazyRoute(() => import("./pages/MarriageSait"), "MarriageSait");
const Account = lazyRoute(() => import("./pages/Account"), "Account");
const Settings = lazyRoute(() => import("./pages/Settings"), "Settings");
const AccountEvents = lazyRoute(() => import("./pages/Settings"), "AccountEvents");
const SaitHub = lazyRoute(() => import("./pages/SaitHub"), "SaitHub");
const Places = lazyRoute(() => import("./pages/Weather"), "Places");
const Market = lazyRoute(() => import("./pages/Market"), "Market");
const Watchlist = lazyRoute(() => import("./pages/MarketPages"), "Watchlist");
const Playlists = lazyRoute(() => import("./pages/Playlists"), "Playlists");
const NepseMovers = lazyRoute(() => import("./pages/MarketPages"), "NepseMovers");
const NepseMostTraded = lazyRoute(() => import("./pages/MarketPages"), "NepseMostTraded");
const NepseStock = lazyRoute(() => import("./pages/MarketPages"), "NepseStock");
const MetalDetail = lazyRoute(() => import("./pages/MarketPages"), "MetalDetail");
const ForexDetail = lazyRoute(() => import("./pages/MarketPages"), "ForexDetail");
const VerifyEmail = lazyRoute(() => import("./pages/VerifyEmail"), "VerifyEmail");
const ResetPassword = lazyRoute(() => import("./pages/ResetPassword"), "ResetPassword");
const AdminBanshabali = lazyRoute(() => import("./pages/AdminBanshabali"), "AdminBanshabali");
const AdminInstalls = lazyRoute(() => import("./pages/AdminInstalls"), "AdminInstalls");
const Privacy = lazyRoute(() => import("./pages/Legal"), "Privacy");
const Terms = lazyRoute(() => import("./pages/Legal"), "Terms");

const rootRoute = createRootRoute({
  component: function RootLayout() {
    // The /panchanga/og-preview route is a headless screenshot target — render
    // it bare (no header / bottom nav) so the captured element is the chart alone.
    const bare = useRouterState({
      select: (s) => ["/panchanga/og-preview", "/panchanga/wallpaper"].includes(s.location.pathname.replace(/\/$/, "")),
    });
    if (bare) {
      return (
        <PanchangaLocationProvider>
          <RouteLoadingProvider>
            <Outlet />
          </RouteLoadingProvider>
        </PanchangaLocationProvider>
      );
    }
    return (
      <PanchangaLocationProvider>
        <RouteLoadingProvider>
          <RouteSeo />
          <AnalyticsTracker />
          <div className="min-h-screen">
            <Header />
            {/* Bottom padding on small screens so page content clears the floating
                MobileBottomNav; removed at lg where the bar is hidden. */}
            <div className="pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
              <RouteHeading />
              <div className="mx-auto max-w-page px-4 empty:hidden">
                <SkyApproximateNotice className="mt-3" />
              </div>
              <Outlet />
              <SiteFooter />
            </div>
            {/* A document's recording keeps playing on every page, with its mini player. */}
            <DocumentAudioHost />
            <DocumentMiniPlayer />
            <DocumentFullPlayer />
            <MobileBottomNav />
          </div>
        </RouteLoadingProvider>
      </PanchangaLocationProvider>
    );
  },
});

/** Pathless layout — keeps the panchanga sidebar mounted across client navigations. */
const panchangaShellRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "panchanga-shell",
  component: PanchangaShellLayout,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  validateSearch: validatePatroMonthBrowseSearch,
  component: Home,
});
const panchangaOgPreviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/panchanga/og-preview",
  validateSearch: validatePanchangaSearch,
  component: PanchangaOgPreview,
});
const panchangaWallpaperRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/panchanga/wallpaper",
  validateSearch: validatePanchangaSearch,
  component: PanchangaWallpaper,
});
const panchangaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/panchanga",
  validateSearch: validatePanchangaSearch,
  component: Panchanga,
});
const panchangaYearRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/panchanga/year",
  validateSearch: validatePanchangaSearch,
  component: PanchangaYear,
});
const avakahadaRoute = createRoute({ getParentRoute: () => panchangaShellRoute, path: "/panchanga/avakahada-chakra", component: AvakahadaChakra });
const dainikKrantiRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/dainikkranti",
  validateSearch: validateDainikKrantiSearch,
  component: DainikKranti,
});
const chandraKrantiLegacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/chandrakranti",
  validateSearch: validateDainikKrantiSearch,
  component: function ChandraKrantiLegacyRedirect() {
    const search = chandraKrantiLegacyRoute.useSearch();
    return <Navigate to="/dainikkranti" search={search} replace />;
  },
});
const dainikKrantiNeLegacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/दैनिकक्रान्ति", // copy-ok: legacy Nepali URL
  validateSearch: validateDainikKrantiSearch,
  component: function DainikKrantiNeLegacyRedirect() {
    const search = dainikKrantiNeLegacyRoute.useSearch();
    return <Navigate to="/dainikkranti" search={search} replace />;
  },
});
const shantiVidhiRoute = createRoute({ getParentRoute: () => rootRoute, path: "/shanti-vidhi", component: ShantiVidhi });
const converterRoute = createRoute({ getParentRoute: () => panchangaShellRoute, path: "/converter", component: Converter });
const holidaysRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/holidays",
  validateSearch: validateHolidaysSearch,
  component: Holidays,
});
const rituRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/ritu",
  validateSearch: validateLocationSearch,
  component: Ritu,
});
const brahmaManaRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/brahma-mana",
  component: BrahmaMana,
});
const weatherRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/weather",
  validateSearch: validateLocationSearch,
  component: Weather,
});
const newsRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/news",
  validateSearch: validateLocationSearch,
  component: News,
});
const kundaliRoute = createRoute({ getParentRoute: () => panchangaShellRoute, path: "/kundali", component: Kundali });
const kundaliDetailRoute = createRoute({ getParentRoute: () => panchangaShellRoute, path: "/kundali/$profileId", component: KundaliDetail });
const kundaliMilanRoute = createRoute({ getParentRoute: () => panchangaShellRoute, path: "/jyotish/kundali-milan", component: KundaliMilan });
const rashifalRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/jyotish/rashifal",
  validateSearch: validatePanchangaSearch,
  component: Rashifal,
});
const vastuRoute = createRoute({ getParentRoute: () => rootRoute, path: "/vastu", component: Vastu });
const yantraRoute = createRoute({ getParentRoute: () => rootRoute, path: "/yantra", component: Yantra });
const yantraGuideRoute = createRoute({ getParentRoute: () => rootRoute, path: "/yantra/$id", component: YantraGuide });
const yantraGroupRoute = createRoute({ getParentRoute: () => rootRoute, path: "/yantra/group/$group", component: YantraGroup });
const banshabaliRoute = createRoute({ getParentRoute: () => rootRoute, path: "/banshabali", component: Banshabali });
const banshabaliJoinRoute = createRoute({ getParentRoute: () => rootRoute, path: "/banshabali/join", component: BanshabaliJoin });
const banshabaliTreeRoute = createRoute({ getParentRoute: () => rootRoute, path: "/banshabali/$treeId", component: BanshabaliTree });
const moreRoute = createRoute({ getParentRoute: () => rootRoute, path: "/more", component: More });
const hubRoute = createRoute({ getParentRoute: () => rootRoute, path: "/hub/$id", component: Hub });
const documentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/documents",
  validateSearch: validateDocumentsListSearch,
  component: Documents,
});
const documentDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/documents/$slug",
  validateSearch: validateDocumentDetailSearch,
  component: DocumentDetail,
});
const documentChapterDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/documents/$slug/$chapter",
  validateSearch: validateDocumentDetailSearch,
  component: DocumentChapterDetail,
});
/** Every mantra with one देवता / ऋषि / छन्द / स्वर: /veda/devata?value=अग्निः */
const vedaVerseDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/veda/$kind",
  validateSearch: validateVedaVerseDetailSearch,
  component: VedaVerseDetail,
});
const learnRoute = createRoute({ getParentRoute: () => rootRoute, path: "/learn", component: Learn });
const learnArticleRoute = createRoute({ getParentRoute: () => rootRoute, path: "/learn/$slug", component: LearnArticle });
const suryakrantiRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/suryakranti",
  // Shareable: ?year=<bs> plus location (city / lat+lon+tz+place).
  validateSearch: validatePanchangaYearSearch,
  component: SunTimesYear,
});
const abhijitMuhurtaRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/abhijit-muhurta",
  validateSearch: validateAbhijitSearch,
  component: AbhijitMuhurta,
});
const panchakPatroRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/panchak-patro",
  validateSearch: validatePanchangaYearSearch,
  component: PanchakPatro,
});
const adhikMaasRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/adhik-maas",
  validateSearch: validatePanchangaYearSearch,
  component: AdhikMaas,
});
const sunTimesLegacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sun-times",
  component: () => <Navigate to="/suryakranti" replace />,
});
/* The Surya Siddhanta history is now the chapter of the founding-texts
   guide, so its old address lands on that chapter. */
const historyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/learn/history",
  component: () => (
    <Navigate to="/learn/$slug" params={{ slug: "surya-siddhanta" }} hash="history" replace />
  ),
});
const historyLegacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/history",
  component: () => <Navigate to="/learn/history" replace />,
});
const elementRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/panchanga/element/$name",
  validateSearch: validateElementPageSearch,
  component: ElementPage,
});
const gocharRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/gochar",
  validateSearch: validateGrahaDaySearch,
  component: Gochar,
});
const grahaSthitiLegacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/panchanga/graha-sthiti",
  validateSearch: validateGrahaDaySearch,
  component: function GrahaSthitiLegacyRedirect() {
    const search = grahaSthitiLegacyRoute.useSearch();
    return <Navigate to="/gochar" search={search} replace />;
  },
});
const grahaAstaRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/panchanga/graha-asta",
  validateSearch: validatePatroYearBrowseSearch,
  component: GrahaAsta,
});
const grahaVakriRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/panchanga/graha-vakri",
  validateSearch: validatePatroYearBrowseSearch,
  component: GrahaVakri,
});
const suryaGrahanRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/panchanga/surya-grahan",
  validateSearch: validatePatroYearBrowseSearch,
  component: SuryaGrahan,
});
const chandraGrahanRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/panchanga/chandra-grahan",
  validateSearch: validatePatroYearBrowseSearch,
  component: ChandraGrahan,
});
const saitRoute = createRoute({
  getParentRoute: () => panchangaShellRoute,
  path: "/sait/$category",
  validateSearch: validatePatroYearBrowseSearch,
  component: SaitPage,
});
/* Root-level, not a panchanga-shell child: the sky wants the full page width,
   and the sidebar has nothing to add beside a canvas. */
const aakashGocharRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/aakash-gochar",
  component: AakashGochar,
});
const marriageSaitRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/vivah-sait",
  validateSearch: validatePatroYearBrowseSearch,
  component: MarriageSait,
});
const accountRoute = createRoute({ getParentRoute: () => rootRoute, path: "/account", component: Account });
const settingsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/account/settings", component: Settings });
const accountEventsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/account/events", component: AccountEvents });
/* The app's hub pages the website lacked: ceremony overview, place picker, market. */
const saitHubRoute = createRoute({ getParentRoute: () => rootRoute, path: "/sait", component: SaitHub });
const placesRoute = createRoute({ getParentRoute: () => rootRoute, path: "/places", component: Places });
const marketRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/market",
  validateSearch: (s: Record<string, unknown>): { tab?: "metals" | "forex" | "shares" } =>
    s.tab === "metals" || s.tab === "forex" || s.tab === "shares" ? { tab: s.tab } : {},
  component: Market,
});
const watchlistRoute = createRoute({ getParentRoute: () => rootRoute, path: "/watchlist", component: Watchlist });
const playlistsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/playlists", component: Playlists });
const nepseMoversRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/nepse/movers",
  validateSearch: (s: Record<string, unknown>): { direction?: "up" | "down" } =>
    s.direction === "up" || s.direction === "down" ? { direction: s.direction } : {},
  component: NepseMovers,
});
const nepseMostTradedRoute = createRoute({ getParentRoute: () => rootRoute, path: "/nepse/most-traded", component: NepseMostTraded });
const nepseStockRoute = createRoute({ getParentRoute: () => rootRoute, path: "/nepse/$symbol", component: NepseStock });
const metalRoute = createRoute({ getParentRoute: () => rootRoute, path: "/metals/$metal", component: MetalDetail });
const forexRoute = createRoute({ getParentRoute: () => rootRoute, path: "/forex/$code", component: ForexDetail });
const verifyEmailRoute = createRoute({ getParentRoute: () => rootRoute, path: "/verify-email", component: VerifyEmail });
const resetPasswordRoute = createRoute({ getParentRoute: () => rootRoute, path: "/reset-password", component: ResetPassword });
const adminBanshabaliRoute = createRoute({ getParentRoute: () => rootRoute, path: "/admin/banshabali", component: AdminBanshabali });
const adminInstallsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/admin/installs", component: AdminInstalls });
const privacyRoute = createRoute({ getParentRoute: () => rootRoute, path: "/privacy", component: Privacy });
const termsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/terms", component: Terms });

/** Children of panchangaShellRoute — the persistent sidebar shell. Also the source of
 *  truth for PANCHANGA_SHELL_PATHS below; don't list these routes anywhere else. */
const panchangaShellChildRoutes = [
  panchangaYearRoute,
  avakahadaRoute,
  dainikKrantiRoute,
  converterRoute,
  holidaysRoute,
  rituRoute,
  brahmaManaRoute,
  weatherRoute,
  newsRoute,
  kundaliRoute,
  kundaliDetailRoute,
  kundaliMilanRoute,
  rashifalRoute,
  suryakrantiRoute,
  abhijitMuhurtaRoute,
  panchakPatroRoute,
  adhikMaasRoute,
  elementRoute,
  gocharRoute,
  grahaAstaRoute,
  grahaVakriRoute,
  suryaGrahanRoute,
  chandraGrahanRoute,
  saitRoute,
];

const routeTree = rootRoute.addChildren([
  indexRoute,
  panchangaShellRoute.addChildren(panchangaShellChildRoutes),
  panchangaOgPreviewRoute,
  panchangaWallpaperRoute,
  panchangaRoute,
  chandraKrantiLegacyRoute,
  dainikKrantiNeLegacyRoute,
  shantiVidhiRoute,
  vastuRoute,
  yantraRoute,
  yantraGuideRoute,
  yantraGroupRoute,
  banshabaliRoute,
  banshabaliJoinRoute,
  banshabaliTreeRoute,
  moreRoute,
  hubRoute,
  documentsRoute,
  documentDetailRoute,
  documentChapterDetailRoute,
  vedaVerseDetailRoute,
  learnRoute,
  historyRoute,
  learnArticleRoute,
  sunTimesLegacyRoute,
  historyLegacyRoute,
  grahaSthitiLegacyRoute,
  aakashGocharRoute,
  marriageSaitRoute,
  accountRoute,
  accountEventsRoute,
  saitHubRoute,
  placesRoute,
  marketRoute,
  watchlistRoute,
  playlistsRoute,
  nepseMoversRoute,
  nepseMostTradedRoute,
  nepseStockRoute,
  metalRoute,
  forexRoute,
  settingsRoute,
  adminInstallsRoute,
  adminBanshabaliRoute,
  verifyEmailRoute,
  resetPasswordRoute,
  privacyRoute,
  termsRoute,
]);

const basepath = import.meta.env.BASE_URL.replace(/\/$/, "");

/** Recovery screen for route errors — bilingual. */
function RouteErrorFallback() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-lg font-semibold text-foreground">{tFor(undefined, "ui.router.x_3f682f0a")}</p>
      <p className="text-sm">{tFor(undefined, "common.route_error_body")}</p>
      <p className="text-sm text-muted-foreground">Something went wrong. Reloading usually fixes this.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
      >
        {tFor(undefined, "ui.router.x_367f4805")}
      </button>
    </div>
  );
}

export function createAppRouter(history?: RouterHistory) {
  return createRouter({
    routeTree,
    defaultErrorComponent: RouteErrorFallback,
    defaultNotFoundComponent: NotFoundPage,
    ...(history ? { history } : {}),
    ...(basepath ? { basepath } : {}),
  });
}

export const router = createAppRouter();

/** Absolute path templates (e.g. "/kundali/$profileId") for pages inside the panchanga shell. */
export const PANCHANGA_SHELL_PATHS: string[] = panchangaShellChildRoutes.map((r) => r.fullPath);

if (import.meta.env.DEV) {
  const computed = PANCHANGA_SHELL_PATHS;
  const canonical = [...PANCHANGA_SHELL_PATHS_CANONICAL];
  if (
    computed.length !== canonical.length ||
    computed.some((p, i) => p !== canonical[i])
  ) {
    console.warn(
      "[router] PANCHANGA_SHELL_PATHS drift — update src/lib/panchanga-shell-paths.ts",
      { computed, canonical },
    );
  }
}

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
