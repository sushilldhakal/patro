// Same-origin by default: nginx proxies "/api" → the FastAPI backend, so the
// browser never makes a cross-origin request (no CORS). Override with
// VITE_API_BASE_URL for a split host (e.g. http://localhost:8080 in dev).
import type { Era, Language } from "@vedic-patro/domain/calendar/era";
import type { InstantQuery } from "@vedic-patro/domain/calendar/instant";
import { readCalendarEra, readUiLanguage } from "@/lib/patro-era";
import {
  buildPatroDayApiQuery,
  patroDayFetchFromApiDateAd,
  patroDayQueryCacheKey,
  type PatroDayFetchState,
  type PatroDisplayContext,
} from "@/lib/patro-day-url";

import {
  withPlaceZone,
  appendLocation,
  configureApiClient,
  sharedMonthStore,
  fetchMonthCalendarRaw,
  fetchPersonalRashifalForDay,
  fetchRashifalForDay,
  get,
  relinkDayDetail,
  requestJson,
  configureStaticData,
  STATIC_DATA_BASE,
  staticJsonFor,
  apiBases,
  DEFAULT_API_VERSION,
  setCalculationResolver,
} from "@vedic-patro/api-client";
import { getCalculation } from "@vedic-patro/domain/calendar/calculation-system";

// Requests shared with the other app — see packages/api-client/src/client.ts.
import {
  withPanchangaCacheVersion,
  PANCHANGA_CACHE_VERSION,
  locationCacheKey,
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
  fetchFestivals,
  elementKeys,
  fetchElementSpans,
  fetchVastuSketch,
  streamKundaliReport,
  yearWheelKeys,
  fetchYearWheelCalendar,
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
  RawMonthDay,
  PanchangaDay,
  MonthCalendar,
  CalendarDay,
} from "@vedic-patro/api-client";
import { tFor } from "@vedic-patro/i18n/runtime";
import { fetchPanchangaAtTimeLocal, fetchPanchangaDayLocal } from "@vedic-patro/api-client";
import { browserResultStore } from "./result-store";
import { makeLocalCalendar, skyChoiceOf } from "@vedic-patro/domain/festivals/local-calendar";
import { STALE_CHUNK } from "./lazy-route";
import { skyLocalEnabled } from "./sky-day";
import { calendarInWorker } from "./calendar-in-worker";
import * as Sentry from "@sentry/react";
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

// Public, cacheable data endpoints live under a version segment (…/api/v1/…) so
// a backend engine bump (v1 → v2) becomes a brand-new CDN object — no Cloudflare
// purge needed. Auth/profile calls stay on the unversioned API_BASE.
const { baseUrl: BASE, dataBaseUrl: DATA_BASE } = apiBases(
  import.meta.env.VITE_API_BASE_URL ?? "/api",
  import.meta.env.VITE_API_VERSION ?? DEFAULT_API_VERSION,
);

/** Unversioned base — used by the auth client (/auth, /profiles). */
export const API_BASE = BASE;
/** Versioned base for public, cacheable data endpoints. */
export const API_DATA_BASE = DATA_BASE;

// A 400 is usually a date the engine can't compute (out of era range, beyond
// the ephemeris); the ApiError carries the backend's explanation. Timeouts and
// "could not connect" come back as NetworkError / TimeoutError.
/**
 * Every data request names its language explicitly. Language and calendar are
 * independent preferences, so the API must never infer the language from `era`
 * (its fallback for a request with none). A `language=` the caller already set
 * (URL-carried or per-request) is kept as is.
 */
function withExplicitLanguage(path: string): string {
  if (/[?&]language=/.test(path)) return path;
  return `${path}${path.includes("?") ? "&" : "?"}language=${readUiLanguage()}`;
}

// Read-only data (documents, cities) from static.vedicpatro.com; VITE_STATIC_DATA_URL=off turns it off.
// The API answers any miss.
configureStaticData(import.meta.env.VITE_STATIC_DATA_URL ?? STATIC_DATA_BASE);
const fetchJson = async <T,>(path: string): Promise<T> =>
  (await staticJsonFor<T>(path)) ?? requestJson<T>(DATA_BASE, withExplicitLanguage(path));

function webLocationKey(location?: LocationParams): string {
  if (!location) return "default";
  if (location.city_id != null) return `city:${location.city_id}`;
  if (location.lat != null && location.lon != null) {
    return `coords:${location.lat.toFixed(4)},${location.lon.toFixed(4)}`;
  }
  if (location.city) return `name:${location.city}`;
  return "default";
}

function webLocationQuery(path: string, location?: LocationParams): string {
  if (!location) return path;
  const params = new URLSearchParams();
  const cityLooksNepali =
    !!location.city && /[\u0900-\u097F]/.test(location.city);
  // Prefer city_id. If a stored preference has Devanagari `city=` (from an older
  // Nepali UI pick) but also has coords, use coords — GeoNames can't resolve नेपाली.
  if (location.city_id != null) {
    params.set("city_id", String(location.city_id));
  } else if (location.city && !cityLooksNepali) {
    params.set("city", location.city);
  } else if (location.lat != null || location.lon != null) {
    if (location.lat != null) params.set("lat", String(location.lat));
    if (location.lon != null) params.set("lon", String(location.lon));
    if (location.timezone) params.set("timezone", location.timezone);
  } else if (location.city) {
    // Last resort: send as-is (may 400 if Devanagari with no coords).
    params.set("city", location.city);
  }
  const qs = params.toString();
  if (!qs) return path;
  return `${path}${path.includes("?") ? "&" : "?"}${qs}`;
}

/**
 * Panchanga, festivals, holidays and kundali all follow the reader's calculation
 * choice (drik / सूर्य सिद्धान्त). Mixing systems overlays the wrong festival
 * dates on a month grid — e.g. drik भाई टीका on सूर्य सिद्धान्त अधिक कार्तिक प्रतिपदा.
 */
setCalculationResolver(() => getCalculation());

// One in ten visits reports why the site's own calendar gave no answer (each method once), so
// Sentry shows what still sends day, month and festival requests to the server.
const reportLocalMisses = Math.random() < 0.1;
const reportedLocalMisses = new Set<string>();
let chunkLost = false;
function reportLocalMiss(method: string, error?: unknown) {
  // A code file that did not load (redeploy, dropped connection) explains every miss after it (PATRO-WEB-H, -J, -K).
  chunkLost ||= error instanceof Error && STALE_CHUNK.test(error.message);
  if (chunkLost) return;
  const key = `${method}:${error ? "error" : "null"}`;
  if (!reportLocalMisses || reportedLocalMisses.has(key)) return;
  reportedLocalMisses.add(key);
  Sentry.withScope((scope) => {
    scope.setTag("local_calendar", method);
    scope.setTag("sky_system", skyChoiceOf(getCalculation())?.system ?? "none");
    if (error) Sentry.captureException(error);
    else Sentry.captureMessage(`Device calendar answered nothing: ${method}`, "warning");
  });
}

configureApiClient({
  baseUrl: BASE,
  dataBaseUrl: DATA_BASE,
  get: fetchJson,
  appendLocation: webLocationQuery,
  locationKey: webLocationKey,
  // Festival lists and holidays from the sky the site carries; the server answers what it cannot.
  // Solved in a worker so a month or year never stalls the page; on this thread when that fails.
  local: withPlaceZone(
    calendarInWorker(
      makeLocalCalendar({
        shared: sharedMonthStore,
        results: browserResultStore(import.meta.url),
        loadSky: async (system) => (await import("./sky")).getSky(system),
        system: () => skyChoiceOf(getCalculation()),
        enabled: skyLocalEnabled,
        onError: (error) => reportLocalMiss("engine", error),
      }),
      {
        baseUrl: BASE,
        dataBaseUrl: DATA_BASE,
        choice: () => ({ system: skyChoiceOf(getCalculation()), enabled: skyLocalEnabled() }),
        onEngineError: (message) => reportLocalMiss("engine", new Error(message)),
      },
    ),
  ),
  onLocalMiss: ({ method, error }) => reportLocalMiss(method, error),
});

// ─── Panchanga ────────────────────────────────────────────────────────────────

export const panchangaKeys = {
  today: (location?: LocationParams) =>
    ["panchanga", "today", locationCacheKey(location)] as const,
  // The same era can be requested in two languages — `language` is part of every key
  // whose payload carries localized labels.
  day: (date: string, era: string, language: Language, location?: LocationParams) =>
    ["panchanga", "day", PANCHANGA_CACHE_VERSION, date, era, language, locationCacheKey(location)] as const,
  daySelection: (state: PatroDayFetchState, location?: LocationParams) =>
    [
      "panchanga",
      "day",
      PANCHANGA_CACHE_VERSION,
      patroDayQueryCacheKey(state),
      state.display.era,
      state.display.language,
      locationCacheKey(location),
    ] as const,
  nepalDay: (date: string, location?: LocationParams) =>
    ["panchanga", "nepal", date, locationCacheKey(location)] as const,
  month: (
    year: number,
    month: number,
    location?: LocationParams,
    full = true,
    excludeInternational = false,
    era: Era = "bs",
    language: Language = readUiLanguage(),
  ) =>
    ["panchanga", "month", era, language, year, month, locationCacheKey(location), full ? "full" : "lite", excludeInternational ? "nointl" : "intl"] as const,
  atTime: (jd: number, clock: string, location?: LocationParams) =>
    ["panchanga", "at-time", PANCHANGA_CACHE_VERSION, jd, clock, locationCacheKey(location)] as const,
  atTimeDay: (state: PatroDayFetchState, clock: string, location?: LocationParams) =>
    [
      "panchanga",
      "at-time",
      PANCHANGA_CACHE_VERSION,
      patroDayQueryCacheKey(state),
      state.display.era,
      state.display.language,
      clock,
      locationCacheKey(location),
    ] as const,
  civil: (date: string, location?: LocationParams) =>
    ["panchanga", "civil", PANCHANGA_CACHE_VERSION, date, locationCacheKey(location)] as const,
  civilDay: (date: string, display: PatroDisplayContext, location?: LocationParams) =>
    ["panchanga", "civil-day", PANCHANGA_CACHE_VERSION, date, display.era, display.language, locationCacheKey(location)] as const,
  header: (year: number, month: number, location?: LocationParams) =>
    ["calendar", "header", year, month, locationCacheKey(location)] as const,
};

export const fetchTodayPanchanga = (
  location?: LocationParams,
  displayEra: Era = readCalendarEra(),
  language: Language = readUiLanguage(),
) =>
  fetchPanchangaDay(
    {
      kind: "today",
      display: {
        era: displayEra,
        language,
      },
    },
    location,
  );

export const PANCHANGA_TODAY_SEGMENT = "today";

export async function fetchPanchangaDay(
  state: import("@/lib/patro-day-url").PatroDayFetchState,
  location?: LocationParams,
  extra?: Record<string, string | number | undefined>,
) {
  // The day is made from the sky the site carries; the server answers what the device cannot (other eras, far dates).
  // Only the midnight reference has a device answer; other extras go to the server.
  const midnight = extra?.reference === "midnight" && Object.keys(extra).length === 1;
  if (!extra || midnight) {
    const named =
      state.kind === "jd"
        ? { jd: state.jd }
        : state.kind === "today"
          ? { today: true }
          : state.inputEra === "bs" || state.inputEra === "ad"
            ? { inputEra: state.inputEra, date: `${state.year}-${String(state.month).padStart(2, "0")}-${String(state.day).padStart(2, "0")}` }
            : null;
    if (named) {
      const local = await fetchPanchangaDayLocal({ ...named, era: state.display.era, language: state.display.language, midnight }, location);
      if (local) return local;
    }
  }
  const qs = buildPatroDayApiQuery(state, {
    festivals: "true",
    detail: "true",
    slim: "true",
    cv: PANCHANGA_CACHE_VERSION,
    ...extra,
  }).toString();
  const path =
    state.kind === "jd"
      ? `/panchanga/jd/${state.jd}`
      : `/panchanga/${PANCHANGA_TODAY_SEGMENT}`;
  return get<PanchangaDay>(appendLocation(`${path}?${qs}`, location)).then(relinkDayDetail);
}

export function fetchRashifal(
  state: import("@/lib/patro-day-url").PatroDayFetchState,
  period: RashifalPeriod,
  location?: LocationParams,
) {
  return fetchRashifalForDay(buildPatroDayApiQuery(state), period, location);
}

/**
 * The personal endpoint takes the profile's stored birth era + civil parts
 * (the API converts) plus the birth place — needed once, to cast the Lagna.
 * `location` is where the transits are read *from* (the viewer's current place).
 */
export function fetchPersonalRashifal(
  state: import("@/lib/patro-day-url").PatroDayFetchState,
  period: RashifalPeriod,
  birth: { moment: InstantQuery; birthLat: number; birthLon: number; birthTz: string },
  location?: LocationParams,
) {
  return fetchPersonalRashifalForDay(buildPatroDayApiQuery(state), period, birth, location);
}

/**
 * Midnight-referenced (civil-day, 00:00→24:00) full panchanga. Same payload
 * shape as {@link fetchPanchangaDay}, but the moving angas (tithi/नक्षत्र/योग/करण,
 * chandra rashi, lagna, tara/chandra bala, panchaka) are read at local midnight
 * so the दिन-रात page view agrees with the दिन-रात chart. Date-properties
 * (festivals, ritu, samvat, sun/moon times, weekday) stay tied to the date.
 */
export const fetchPanchangaCivilDay = (
  civilDateAd: string,
  display: PatroDisplayContext,
  location?: LocationParams,
) =>
  fetchPanchangaDay(
    patroDayFetchFromApiDateAd(civilDateAd, display),
    location,
    { reference: "midnight" },
  );

/** Ephemeris panchanga at observer-local `clock` on the browsed civil day. */
export const fetchPanchangaAtTimeForDay = (
  dayState: PatroDayFetchState,
  clock: string,
  location?: LocationParams,
  options?: { ayanamsha?: string; resolvedJdUt?: number },
) => {
  const params = new URLSearchParams();
  params.set("cv", PANCHANGA_CACHE_VERSION);
  params.set("clock", clock);
  if (options?.ayanamsha) params.set("ayanamsha", options.ayanamsha);

  if (dayState.kind === "input") {
    const dayQs = buildPatroDayApiQuery(dayState);
    dayQs.forEach((value, key) => {
      if (key !== "cv") params.set(key, value);
    });
  } else if (dayState.kind === "jd") {
    params.set("jd", String(dayState.jd));
  } else {
    const dayQs = buildPatroDayApiQuery(dayState);
    dayQs.forEach((value, key) => {
      if (key !== "cv") params.set(key, value);
    });
    const jd = options?.resolvedJdUt;
    if (jd != null) params.set("jd", String(jd));
  }

  const named =
    dayState.kind === "jd"
      ? { jd: dayState.jd }
      : dayState.kind === "today"
        ? options?.resolvedJdUt != null ? { jd: options.resolvedJdUt } : { today: true }
        : dayState.inputEra === "bs" || dayState.inputEra === "ad"
          ? { inputEra: dayState.inputEra, date: `${dayState.year}-${String(dayState.month).padStart(2, "0")}-${String(dayState.day).padStart(2, "0")}` }
          : null;
  const server = () =>
    get<PanchangaDay>(
      appendLocation(
        withPanchangaCacheVersion(`/panchanga/at-time?${params.toString()}`),
        location,
      ),
    );
  if (!named) return server();
  return fetchPanchangaAtTimeLocal(
    { ...named, clock, era: dayState.display.era, language: dayState.display.language, ayanamsha: options?.ayanamsha },
    location,
  ).then((local) => local ?? server());
};

function parsePakshaName(label?: string): string | undefined {
  if (!label) return undefined;
  const lower = label.toLowerCase();
  if (lower.includes("shukla") || label.includes(/* copy-ok */ "शुक्ल")) return "shukla";
  if (lower.includes("krishna") || label.includes(/* copy-ok */ "कृष्ण")) return "krishna";
  return undefined;
}

function parsePakshaNeShort(label?: string): string | undefined {
  if (!label) return undefined;
  if (label.includes(/* copy-ok */ "शुक्ल")) return tFor("ne", "common.paksha_shukla");
  if (label.includes(/* copy-ok */ "कृष्ण")) return tFor("ne", "common.paksha_krishna");
  return undefined;
}

function resolveNestedChandraRashi(nested?: CalendarDay["panchanga"]) {
  const raw = nested?.chandra_rashi;
  if (raw && typeof raw === "object") {
    const obj = raw as { name?: string; name_ne?: string };
    return { en: obj.name, ne: obj.name_ne ?? nested?.chandra_rashi_ne };
  }
  return {
    en: typeof raw === "string" ? raw : undefined,
    ne: nested?.chandra_rashi_ne,
  };
}

function normalizeMonthDay(day: RawMonthDay): CalendarDay {
  const nested = day.panchanga;
  const nestedRashi = resolveNestedChandraRashi(nested);
  const paksha =
    day.paksha ??
    parsePakshaName(nested?.paksha) ??
    parsePakshaName(nested?.paksha_ne);
  const pakshaNe =
    day.paksha_ne ??
    parsePakshaNeShort(nested?.paksha_ne) ??
    nested?.paksha_ne;

  return {
    ...day,
    day: day.day_bs ?? day.day,
    paksha,
    paksha_ne: pakshaNe,
    aayan: day.aayan ?? nested?.aayan,
    aayan_ne: day.aayan_ne ?? nested?.aayan_ne,
    ayana_mark: day.ayana_mark ?? nested?.ayana_mark,
    nakshatra: day.nakshatra ?? nested?.nakshatra?.name,
    nakshatra_ne: day.nakshatra_ne ?? nested?.nakshatra?.name_ne,
    yoga: day.yoga ?? nested?.yoga?.name,
    yoga_ne: day.yoga_ne ?? nested?.yoga?.name_ne,
    karana: day.karana ?? nested?.karana?.name,
    karana_ne: day.karana_ne ?? nested?.karana?.name_ne,
    moonrise: day.moonrise ?? nested?.moon?.rise,
    moonrise_local: day.moonrise_local,
    moonset: day.moonset ?? nested?.moon?.set,
    moonset_local: day.moonset_local,
    chandra_rashi: day.chandra_rashi ?? nestedRashi.en,
    chandra_rashi_ne: day.chandra_rashi_ne ?? nestedRashi.ne,
  };
}

export const fetchMonthCalendar = async (
  year: number,
  month: number,
  location?: LocationParams,
  options?: { clock?: string; full?: boolean; excludeInternational?: boolean; era?: Era; slim?: boolean; language?: Language },
): Promise<MonthCalendar> => {
  // Always name the UI language — never let the API infer it from the era.
  const data = await fetchMonthCalendarRaw(year, month, location, {
    ...options,
    language: options?.language ?? readUiLanguage(),
  });
  return { ...data, calendar: data.calendar.map(normalizeMonthDay) };
};

