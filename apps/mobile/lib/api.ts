import { Platform } from "react-native";
import * as Sentry from "@sentry/react-native";
import { isCapturing, offlineAwareGet } from "@/lib/offline/offline-http";
import Constants from "expo-constants";
import {
  appendBirthInstantParams,
  appendInstantParams,
  instantCacheKey,
} from "@vedic-patro/domain/calendar/instant-query";
import type { Era } from "@vedic-patro/domain/calendar/era";
import { getRequestedLanguage } from "@vedic-patro/i18n/runtime";
import type { InstantQuery } from "@vedic-patro/domain/calendar/instant";

import {
  withPlaceZone,
  appendLocation,
  configureApiClient,
  sharedMonthStore,
  fetchFestivals as fetchFestivalsFor,
  fetchMonthCalendarRaw,
  fetchPersonalRashifalForDay,
  fetchRashifalForDay,
  get,
  setCalculationResolver,
} from "@vedic-patro/api-client";
import { getCalculation, withCalculation } from "@vedic-patro/domain/calendar/calculation-system";

// Requests shared with the other app — see packages/api-client/src/client.ts.
import {
  PANCHANGA_CACHE_VERSION,
  SAIT_CACHE_VERSION,
  apiErrorFrom,
  DEFAULT_TIMEOUT_MS,
  fetchWithTimeout,
  configureStaticData,
  STATIC_DATA_BASE,
  staticResponseFor,
  apiBases,
  DEFAULT_API_VERSION,
  PRODUCTION_API_BASE,
} from "@vedic-patro/api-client";
export {
  withPanchangaCacheVersion,
  withSaitCacheVersion,
  withGrahaCacheVersion,
  GRAHA_CACHE_VERSION,
  PANCHANGA_CACHE_VERSION,
  SAIT_CACHE_VERSION,
  KUNDALI_ENGINE_VERSION,
  BHAVA_REFERENCE_VERSION,
  YOGA_REFERENCE_VERSION,
  excludeParam,
  ApiError,
  locationCacheKey,
  fetchNearestCity,
  fetchJanmaRashi,
  fetchPanchangaAtTime,
  seasonsKeys,
  fetchTropicalSeasons,
  vimshottariKeys,
  fetchVimshottari,
  fetchSait,
  saitDetailKey,
  saitPersonalizeKey,
  fetchSaitPersonalize,
  fetchElementDay,
  fetchAdToBs,
  fetchBsToAd,
  fetchSpecialMonths,
  shadbalaKeys,
  fetchShadbala,
  fetchYogaReference,
  fetchBhavaReference,
  kundaliDetailKeys,
  fetchKundaliDetail,
  fetchDashaChildren,
  milanKeys,
  fetchKundaliMilan,
  fetchGrahaAstaYear,
  fetchGrahaVakriYear,
  fetchEclipseYear,
  fetchPanchakYear,
  fetchYearSunTimes,
  cityKeys,
  searchCities,
  fetchSaitDetail,
  fetchSaitMonthAll,
  fetchGocharIngress,
  fetchPatroCapabilities,
  fetchCivilTimeline,
  gocharKeys,
  fetchGochar,
  grahaDetailKeys,
  fetchGrahaSthiti,
  panchakKeys,
  saitKeys,
  fetchHolidays,
  elementKeys,
  fetchElementSpans,
  fetchVastuSketch,
  streamKundaliReport,
  yearWheelKeys,
  fetchYearWheelCalendar,
  yearWheelRequestPath,
  fetchPopularCities,
  fetchNepalPanchanga,
  fetchGocharJd,
  fetchPanchangaAtTimeJd,
  fetchCalendarHeader,
  patroKeys,
  fetchPatroMonth,
  holidayKeys,
  fetchUpcomingFestivals,
  fetchSaitYears,
  saitMonthAllKey,
  fetchSaitAbout,
  fetchSaitAboutCategory,
  fetchElements,
  fetchElementMonth,
  convertorKeys,
  kundaliKeys,
  fetchKundali,
  SUN_YEAR_DATA_VERSION,
  sunYearKeys,
  grahaSthitiRequestForDisplay,
  fetchPanchanga,
  rashifalKeys,
} from "@vedic-patro/api-client";

// Shared with the other app — see packages/api-client.
import type {
  LocationParams,
  RashifalPeriod,
  MonthCalendar,
  CalendarDay,
  MonthBrowseEra,
} from "@vedic-patro/api-client";
import { makeLocalCalendar, skyChoiceOf } from "@vedic-patro/domain/festivals/local-calendar";
export type {
  LocationParams,
  JanmaRashi,
  RashifalDashaPeriod,
  RashifalDasha,
  RashifalPersonal,
  CivilTimelineSeg,
  CivilTimelineBand,
  CivilTimelineHora,
  CivilTimelineLagna,
  TropicalSeasonBoundary,
  VimshottariPeriod,
  VimshottariResponse,
  GocharNextEntry,
  VedicStarPosition,
  GrahaVakriEvent,
  SunYearDay,
  SunYearMonth,
  SaitMonthEntry,
  SaitResponse,
  BratabandhaNakshatraMode,
  SaitSuitability,
  SaitShuddhiTone,
  SaitShuddhiPlanet,
  SaitShuddhi,
  SaitKumbha,
  SaitAgniMukha,
  SaitAnnaMonth,
  SaitPersonalizeDay,
  SaitPersonalizeResponse,
  SaitMonthAllResponse,
  ElementKind,
  ElementStamp,
  ElementSpan,
  ElementSpansResponse,
  SpecialMonthsResponse,
  ShadbalaStatus,
  ShadbalaBreakdown,
  ShadbalaSubBalas,
  ShadbalaSummaryRef,
  DmsParts,
  GrahaRelation,
  GrahaDignity,
  VargaChartEntry,
  VargaCharts,
  AshtakavargaSignRow,
  ShodhyaPindaRow,
  AshtakavargaData,
  BhavaBalaHouse,
  BhavaBalaData,
  YuddhaWar,
  YuddhaData,
  KundaliYoga,
  YogaReferenceEntry,
  YogaReferenceResponse,
  BhavaReferenceGrahaDrishti,
  BhavaReferenceHouseInfo,
  BhavaReferenceHouseDetail,
  BhavaReferenceGrahaKarakatva,
  BhavaReferenceRating,
  BhavaReferenceHouseSaravaliEntry,
  BhavaReferenceHouseSaravali,
  BhavaReferenceYuti,
  BhavaReferenceNaadiSutra,
  BhavaReferenceBhaveshEntry,
  BhavaReferenceBhaveshSupplementaryEntry,
  BhavaReferenceLalKitabYuti,
  BhavaReferencePhaladeepikaKarakatva,
  BhavaReferenceDusthaSusthaRule,
  BhavaReferenceRashiClassification,
  BhavaReferenceExaltationDebilitation,
  BhavaReferenceNaturalFriendship,
  BhavaReferenceGrahaAnimalBird,
  BhavaReferenceGrahaGrainMetalTaste,
  BhavaReferenceGrahaRemedy,
  BhavaReferencePayload,
  BilingualValue,
  JanmaAvakahadaData,
  GhadiPalaVipala,
  KundaliBirthMeta,
  DashaTreeNode,
  DashaTreeResponse,
  UpagrahaDetailRow,
  VimshopakaGrade,
  VimshopakaClassification,
  VimshopakaPlanet,
  VimshopakaData,
  GrahaShantiRemedy,
  GrahaShantiTier,
  GrahaShantiFinding,
  GrahaShantiRecommendation,
  DashaSystem,
  KutaId,
  KutaRow,
  MilanDoshaRow,
  AshtakutaResult,
  MilanPerson,
  KundaliMilanResponse,
  ReportConfidence,
  ReportItem,
  ReportSection,
  ReportRashiRef,
  ReportMeta,
  ReportHeader,
  ReportRecord,
  PushkaraNavamshaHit,
  LagnaSpan,
  RashiSpan,
  NakshatraPadaSpan,
  BalamChip,
  BalamTill,
  BalamBlock,
  NavataraTone,
  NavataraRow,
  NavataraTableBlock,
  RashifalPeriod,
  RashifalDomainKey,
  RashifalComponent,
  RashifalDomain,
  RashifalGocharRow,
  RashifalLordBlock,
  RashifalHoraWindow,
  RashifalDayMarker,
  RashifalFrame,
  ApiHoraSlot,
  UdayaLagnaRow,
  MuhurtaNowBlock,
  PlanetInfo,
  Festival,
  LunarLayer,
  Holiday,
  ConvertAdToBs,
  ConvertBsToAd,
  VastuSketchRequest,
  VastuAyadi,
  PatroApiLimits,
  City,
  CitiesSearchResponse,
  NearestCityResponse,
  CivilTimeline,
  TropicalSeasonsResponse,
  GocharIngressEvent,
  GocharIngressResponse,
  GocharGraha,
  GocharResponse,
  GrahaSthitiRow,
  GrahaSthitiResponse,
  AstaStamp,
  GrahaAstaPeriod,
  GrahaAstaResponse,
  GrahaVakriResponse,
  EclipseEvent,
  EclipseYearResponse,
  PanchakMomentResponse,
  PanchakPeriodResponse,
  PanchakYearResponse,
  RawMonthDay,
  SunYearResponse,
  UpcomingFestival,
  UpcomingFestivalsResponse,
  SaitDetailDay,
  SaitDetailResponse,
  SaitRuleItem,
  SaitAboutCategory,
  SaitAboutResponse,
  ElementInfo,
  ElementMonthDay,
  ElementMonthResponse,
  ElementDayResponse,
  ElementSpanRange,
  ShadbalaPlanet,
  ShadbalaResponse,
  KundaliDetailResponse,
  MilanPersonQuery,
  SuryaNakshatra,
  RashifalSignBlock,
  RashifalIngress,
  RashifalBlock,
  PanchakaSegment,
  NivasShoolDirection,
  NivasShoolSegment,
  NivasShoolBlock,
  PanchangaAtTime,
  EraDateSpelling,
  EraDateParts,
  PanchangaDay,
  MonthCalendar,
  YearCalendar,
  CalendarDayAnga,
  CalendarDayDetail,
  CalendarDay,
  PatroMonth,
  PatroDay,
  HolidaysResponse,
  FestivalsResponse,
  KundaliResponse,
  CalendarHeader,
  VastuSketchResponse,
  PatroSolarCorrection,
  PanchangaAnga,
  PlanetBlock,
  SolarCorrection,
  MonthBrowseEra,
  YearWheelMonth,
  YearWheelCalendarDay,
  YearWheelCalendar,
  TropicalSeasonSegment,
} from "@vedic-patro/api-client";

export {
  patroCapabilitiesKey,
  specialMonthsKeys,
  bhavaReferenceKeys,
  dashaExpandKeys,
  RASHIFAL_PERIODS,
  RASHIFAL_DOMAINS,
} from "@vedic-patro/api-client";

const extra = Constants.expoConfig?.extra ?? {};
// Canonical host (www) — the apex `vedicpatro.com` 301-redirects to www, which
// native fetch follows silently but the browser blocks on cross-origin (the
// redirect carries no CORS header). Hitting www directly avoids the hop.
const CONFIGURED_API_BASE = (extra.apiBaseUrl as string) ?? PRODUCTION_API_BASE;
// On the *web* build in dev, the production API sends no CORS headers, so a
// cross-origin browser fetch is blocked. Route through the same-origin `/api`
// Metro dev proxy instead (see metro.config.js). Native and web-production hit
// the real host directly.
export const API_VERSION = (extra.apiVersion as string) ?? DEFAULT_API_VERSION;
export const { baseUrl: API_BASE, dataBaseUrl: DATA_BASE } = apiBases(
  Platform.OS === "web" && __DEV__ ? "/api" : CONFIGURED_API_BASE,
  API_VERSION,
);

export const DEFAULT_LOCATION: LocationParams = {
  city_id: 1283240,
  timezone: "Asia/Kathmandu",
};

function appLocationQuery(path: string, location?: LocationParams): string {
  const loc = location ?? DEFAULT_LOCATION;
  const params = new URLSearchParams();
  if (loc.city_id != null) params.set("city_id", String(loc.city_id));
  if (loc.lat != null) params.set("lat", String(loc.lat));
  if (loc.lon != null) params.set("lon", String(loc.lon));
  if (loc.timezone) params.set("timezone", loc.timezone);
  const qs = params.toString();
  if (!qs) return path;
  return `${path}${path.includes("?") ? "&" : "?"}${qs}`;
}

/**
 * The URL actually sent: with a `city_id` the server takes the place (and its
 * timezone) from the city and ignores `lat`/`lon`/`timezone` — the response is
 * byte-identical without them. Sending them anyway made every app URL a
 * different CDN object from the website's (which sends `city_id` alone), so the
 * app missed the Cloudflare cache the website keeps warm and waited 1–2 s on
 * the origin per request instead of ~50 ms. `path` itself keeps them, so query
 * keys and offline-download keys are unchanged.
 */
function networkPath(path: string): string {
  const q = path.indexOf("?");
  if (q === -1) return path;
  // Filtered as raw text, not re-encoded: other params (`+05:45` offsets) must go out byte-for-byte.
  const pairs = path.slice(q + 1).split("&");
  if (!pairs.some((p) => p.startsWith("city_id="))) return path;
  const kept = pairs.filter((p) => !/^(lat|lon|timezone)=/.test(p));
  return `${path.slice(0, q)}?${kept.join("&")}`;
}

// Every public read goes through here, so a response saved by the offline
// download (lib/offline) answers the same request when there is no network.
/**
 * How long a screen waits for the server before falling back to the saved copy
 * or showing its error. The shared default (120 s) suits the website on a fast
 * line; on a weak phone signal it kept a screen on its loader for minutes. 45 s
 * still covers the slowest first-time server build (a cold year, ~25 s). An
 * offline download keeps the long default — nobody is waiting on one screen.
 */
const SCREEN_TIMEOUT_MS = 45_000;

/**
 * Language and calendar are independent preferences, so the same era is now
 * requested in either language (BS in English letters, AD in Nepali). The server
 * defaults `language` from `era`, which is no longer what the reader asked for:
 * the month request is stamped with the UI language (the shared client derives it
 * from the era), and a day's panchanga — which names none — gets it added.
 * Festival listings carry their own explicit language (see `fetchFestivals`).
 */
const MONTH_PATH = /^\/panchanga\/(?:(?:ad|bc)\/)?-?\d+\/\d+(?:\?|$)/;
const DAY_PATH = /^\/panchanga\/\d{4}-\d{2}-\d{2}(?:\?|$)/;

export function uiLanguage(): "ne" | "en" {
  // The reader's pick, even while the English bundle is still loading — what the data should be asked in.
  return getRequestedLanguage() === "en" ? "en" : "ne";
}

function withUiLanguage(path: string): string {
  const isMonth = MONTH_PATH.test(path);
  if (!isMonth && !DAY_PATH.test(path)) return path;
  const lang = uiLanguage();
  if (isMonth) {
    return /[?&]language=/.test(path)
      ? path.replace(/([?&]language=)[^&]*/, `$1${lang}`)
      : `${path}${path.includes("?") ? "&" : "?"}language=${lang}`;
  }
  return /[?&]language=/.test(path) ? path : `${path}${path.includes("?") ? "&" : "?"}language=${lang}`;
}

/**
 * The reader's calculation (system and drik ayanamsha) rides in the path itself, not
 * only on the wire: the offline store keys saved responses by this path, so a Surya
 * Siddhanta or KP copy never answers another calculation's screen, online or off.
 */
function withReaderCalculation(path: string): string {
  return withCalculation(path, getCalculation());
}

async function offlineAwareJson<T>(rawPath: string): Promise<T> {
  const path = withReaderCalculation(withUiLanguage(rawPath));
  return offlineAwareGet<T>(
    path,
    async () =>
      (await staticResponseFor(path)) ??
      fetchWithTimeout(`${DATA_BASE}${networkPath(path)}`, path, {
        timeoutMs: isCapturing() ? DEFAULT_TIMEOUT_MS : SCREEN_TIMEOUT_MS,
      }),
    (res) => apiErrorFrom(res, path),
  );
}

function locationKey(loc?: LocationParams): string {
  const l = loc ?? DEFAULT_LOCATION;
  return [l.city_id, l.lat, l.lon, l.timezone].join(":");
}

// Read-only data (documents, cities) from static.vedicpatro.com; an update can turn it off with
// EXPO_PUBLIC_STATIC_DATA_URL=off. The API answers any miss.
configureStaticData(process.env.EXPO_PUBLIC_STATIC_DATA_URL ?? STATIC_DATA_BASE);

// Every other request (streamed kundali reports, posts) gets it at the fetch itself.
setCalculationResolver(() => getCalculation());

// One in ten sessions reports why the phone's own calendar gave no answer (each method once), so
// Sentry shows what still sends day, month and festival requests to the server.
const reportLocalMisses = Math.random() < 0.1;
const reportedLocalMisses = new Set<string>();
// Which null a method returned, set just before it answers null (see makeLocalCalendar's onMiss).
const missReasons = new Map<string, string>();
function reportLocalMiss(method: string, error?: unknown) {
  const reason = error ? undefined : missReasons.get(method);
  missReasons.delete(method);
  const key = `${method}:${error ? "error" : "null"}${reason ? `:${reason}` : ""}`;
  if (!reportLocalMisses || reportedLocalMisses.has(key)) return;
  const system = skyChoiceOf(getCalculation())?.system ?? "none";
  // Planned, not a miss: the phone computes only the Surya text's eclipses; Drik ones come from the server.
  if (!error && method === "eclipse" && system !== "surya") return;
  reportedLocalMisses.add(key);
  Sentry.withScope((scope) => {
    scope.setTag("local_calendar", method);
    if (reason) scope.setTag("miss_reason", reason);
    scope.setTag("sky_system", system);
    if (error) Sentry.captureException(error);
    else Sentry.captureMessage(`Device calendar answered nothing: ${method}`, "warning");
  });
}

/**
 * React Native runs the calendar on its one JS thread (no workers for ordinary modules), so each
 * solve starts once the thread is idle: after the tap, scroll or screen transition that asked for
 * it, never more than 120 ms late. The web build runs the same calendar in a worker instead.
 */
function afterIdle<T extends object>(calendar: T): T {
  const idle = () => new Promise<void>((resolve) => requestIdleCallback(() => resolve(), { timeout: 120 }));
  const wrappers = new Map<PropertyKey, unknown>();
  return new Proxy(calendar, {
    get(target, key) {
      const method: unknown = Reflect.get(target, key);
      if (typeof method !== "function") return method;
      let wrapper = wrappers.get(key);
      if (!wrapper) {
        wrapper = async (...args: unknown[]) => {
          await idle();
          return Reflect.apply(method, target, args);
        };
        wrappers.set(key, wrapper);
      }
      return wrapper;
    },
  });
}

configureApiClient({
  baseUrl: API_BASE,
  dataBaseUrl: DATA_BASE,
  get: offlineAwareJson,
  appendLocation: appLocationQuery,
  locationKey,
  // Festival lists and holidays from the sky the app carries; the server answers what it cannot.
  // An update can turn it off with EXPO_PUBLIC_SKY_LOCAL=off.
  local: withPlaceZone(afterIdle(makeLocalCalendar({
    shared: sharedMonthStore,
    loadSky: async (system) => (await import("@/lib/sky")).getSky(system),
    system: () => skyChoiceOf(getCalculation()),
    enabled: () => process.env.EXPO_PUBLIC_SKY_LOCAL !== "off",
    onError: (error) => reportLocalMiss("engine", error),
    onMiss: (method, reason) => missReasons.set(method, reason),
  }))),
  onLocalMiss: ({ method, error }) => reportLocalMiss(method, error),
});

/**
 * Query keys of requests that now go out with the UI language next to the era
 * (see `withUiLanguage`). Bumped with the key shape, so a copy cached before the
 * language joined the key (a Nepali payload under an English screen) is not reused.
 */
const LANGUAGE_KEY_VERSION = `${PANCHANGA_CACHE_VERSION}.l1`;

export const panchangaKeys = {
  today: (loc?: LocationParams) => ["panchanga", "today", locationKey(loc)] as const,
  day: (date: string, era: string, loc?: LocationParams) =>
    ["panchanga", "day", LANGUAGE_KEY_VERSION, date, era, uiLanguage(), locationKey(loc)] as const,
  atTime: (datetime: string, loc?: LocationParams) =>
    ["panchanga", "at-time", PANCHANGA_CACHE_VERSION, datetime, locationKey(loc)] as const,
  civil: (date: string, loc?: LocationParams) =>
    ["panchanga", "civil", PANCHANGA_CACHE_VERSION, date, locationKey(loc)] as const,
};

export const apiKeys = {
  month: (y: number, m: number, loc?: LocationParams, era: MonthBrowseEra = "bs") =>
    ["month", LANGUAGE_KEY_VERSION, era, uiLanguage(), y, m, locationKey(loc)] as const,
  /** Same request as `panchangaKeys.day`, so the same key: the home panel's day is the panchanga page's. */
  panchanga: (date: string, era: string, loc?: LocationParams) => panchangaKeys.day(date, era, loc),
  today: (loc?: LocationParams) => ["panchanga", "today", locationKey(loc)] as const,
  holidays: (year: number) => ["holidays", year] as const,
  convertAd: (d: string) => ["convert", "ad", d] as const,
  convertBs: (d: string) => ["convert", "bs", d] as const,
  saitMonthAll: (y: number, m: number, loc?: LocationParams) =>
    ["sait", "month-all", SAIT_CACHE_VERSION, y, m, locationKey(loc)] as const,
  festivals: (year: number, language: "ne" | "en" = uiLanguage()) =>
    ["festivals", "bs", year, language] as const,
};

export const fetchMonthCalendar = async (
  year: number,
  month: number,
  location?: LocationParams,
  options?: { era?: MonthBrowseEra; full?: boolean; slim?: boolean },
): Promise<MonthCalendar> => {
  const data = await fetchMonthCalendarRaw(year, month, location, options);
  return { ...data, calendar: data.calendar.map(normalizeMonthDay) };
};

/** Festival listing in the UI language (an explicit `language` wins — the offline pack saves both). */
export const fetchFestivals = (
  year: number,
  options: { era?: Era; language?: "ne" | "en"; month?: number; location?: LocationParams } = {},
) => fetchFestivalsFor(year, { ...options, language: options.language ?? uiLanguage() });

function normalizeMonthDay(day: CalendarDay): CalendarDay {
  const nested = day.panchanga;

  return {
    ...day,
    nakshatra: day.nakshatra ?? nested?.nakshatra?.name,
    nakshatra_ne: day.nakshatra_ne ?? nested?.nakshatra?.name_ne,
    yoga: day.yoga ?? nested?.yoga?.name,
    yoga_ne: day.yoga_ne ?? nested?.yoga?.name_ne,
    karana: day.karana ?? nested?.karana?.name,
    karana_ne: day.karana_ne ?? nested?.karana?.name_ne,
    moonrise: day.moonrise ?? nested?.moon?.rise,
    moonset: day.moonset ?? nested?.moon?.set,
    chandra_rashi: day.chandra_rashi ?? nested?.chandra_rashi,
    chandra_rashi_ne: day.chandra_rashi_ne ?? nested?.chandra_rashi_ne,
  };
}

export function fetchRashifal(dateAd: string, period: RashifalPeriod, location?: LocationParams) {
  return fetchRashifalForDay(new URLSearchParams({ date: dateAd, era: "ad" }), period, location);
}

export function fetchPersonalRashifal(
  dateAd: string,
  period: RashifalPeriod,
  birth: { moment: InstantQuery; birthLat: number; birthLon: number; birthTz: string },
  location?: LocationParams,
) {
  return fetchPersonalRashifalForDay(new URLSearchParams({ date: dateAd, era: "ad" }), period, birth, location);
}
