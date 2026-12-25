/**
 * The request side of the API client, shared by the website and the mobile app.
 *
 * Each app plugs in how a request is actually made — the website calls fetch;
 * the app also answers from its offline download — by calling
 * `configureApiClient()` once, from its lib/api.ts. Everything here builds
 * paths and calls that transport, so a request is written once for both apps.
 *
 * Request URLs are part of the contract: the CDN caches by URL and the app's
 * offline download stores responses under the exact URL its screens ask for.
 * Change a path or the order of its query parameters only on purpose.
 */
import type {
  BhavaReferencePayload,
  CalendarHeader,
  CitiesSearchResponse,
  City,
  CivilTimeline,
  ConvertAdToBs,
  ConvertBsToAd,
  DashaSystem,
  DashaExpandResponse,
  EclipseYearResponse,
  ElementDayResponse,
  ElementInfo,
  ElementMonthResponse,
  ElementSpanRange,
  ElementSpansResponse,
  EraDateParts,
  FestivalsResponse,
  GocharIngressResponse,
  GocharResponse,
  GrahaAstaResponse,
  GrahaSthitiResponse,
  GrahaVakriResponse,
  HolidaysResponse,
  JanmaRashi,
  KundaliDetailResponse,
  KundaliMilanResponse,
  KundaliResponse,
  LocationParams,
  MilanPersonQuery,
  MonthCalendar,
  NearestCityResponse,
  PanchakYearResponse,
  PanchangaDay,
  PatroApiLimits,
  PatroMonth,
  RashifalBlock,
  RashifalPeriod,
  RashifalPersonal,
  RawMonthDay,
  ReportRecord,
  SaitAboutCategory,
  SaitAboutResponse,
  SaitDetailResponse,
  SaitMonthAllResponse,
  SaitPersonalizeResponse,
  SaitResponse,
  ShadbalaResponse,
  SpecialMonthsResponse,
  SunYearResponse,
  WeatherForecastResponse,
  NewsFeedParams,
  NewsFeedResponse,
  TropicalSeasonsResponse,
  UpcomingFestivalsResponse,
  VastuSketchRequest,
  VastuSketchResponse,
  VimshottariResponse,
  YearWheelCalendar,
  YogaReferenceResponse,
} from "./types";
import {
  appendBirthInstantParams,
  appendInstantParams,
  instantCacheKey,
} from "@vedic-patro/domain/calendar/instant";
import type { Era } from "@vedic-patro/domain/calendar/era";
import { calculationKey } from "@vedic-patro/domain/calendar/calculation-system";
import { normalizeLang, type Lang } from "@vedic-patro/domain/locale";
import type { InstantQuery } from "@vedic-patro/domain/calendar/instant";
import { rememberCity, type LocalCalendar, type SharedMonthStore } from "@vedic-patro/domain/festivals/local-calendar";
import { apiErrorFrom, fetchBuffered, fetchWithTimeout, NetworkError, requestBytes, requestJson, TimeoutError } from "./http";
import { checkResponse } from "./response-shape";
import { staticCitySearch, staticFestivalYear, staticLiveJson, staticNearestCity } from "./static-data";

// ─── Cache versions ───────────────────────────────────────────────────────────
// Appended to cacheable URLs so a backend/engine change mints fresh CDN objects
// instead of serving stale ones. Bump here — one place for both apps. The four below also name the phone's
// saved results folder (apps/mobile/lib/result-store.ts): bump one whenever a calculation's answer changes.

/** Keep in step with CACHE_PAYLOAD_VERSION in apps/api/services/panchanga/panchanga_cache.py. */
export const PANCHANGA_CACHE_VERSION = "6511";
/** Sait listings (`sv=`). Bump when the sait engine changes. */
export const SAIT_CACHE_VERSION = "21";
/** Graha sthiti / asta / vakri / eclipse (`gv=`). */
export const GRAHA_CACHE_VERSION = "6";
export const KUNDALI_ENGINE_VERSION = "10";
export const BHAVA_REFERENCE_VERSION = "26";
export const YOGA_REFERENCE_VERSION = "3";

// ─── Base URLs ────────────────────────────────────────────────────────────────

/** The production API (canonical www host: the apex 301-redirects, which a cross-origin browser fetch cannot follow). */
export const PRODUCTION_API_BASE = "https://www.vedicpatro.com/api";

/** Public, cacheable data lives under a version segment so an engine bump becomes new CDN objects. */
export const DEFAULT_API_VERSION = "v1";

/**
 * The two bases every request is built on, from an app's configured base:
 * `baseUrl` (…/api — accounts, meta) and `dataBaseUrl` (…/api/v1 — data).
 * Trailing slashes are dropped so `${base}/v1` never becomes `…/api//v1`.
 */
export function apiBases(base: string, version: string = DEFAULT_API_VERSION): { baseUrl: string; dataBaseUrl: string } {
  const baseUrl = base.replace(/\/+$/, "") || "/api";
  return { baseUrl, dataBaseUrl: `${baseUrl}/${version}` };
}

// ─── Transport ────────────────────────────────────────────────────────────────

export interface ApiTransport {
  /** Unversioned API base (`…/api`), for the few calls outside the versioned data base. */
  baseUrl: string;
  /** Versioned data base (`…/api/v1`), for requests that are not a plain GET. */
  dataBaseUrl: string;
  /** GET a path under the versioned data base (`/panchanga/…`) and parse the JSON. */
  get<T>(path: string): Promise<T>;
  /** Append the location query this app sends (its exact form is part of the URL contract). */
  appendLocation(path: string, location?: LocationParams): string;
  /** Stable fragment identifying a location in query keys and local caches. */
  locationKey(location?: LocationParams): string;
  /**
   * What this app derives by itself from the sky it carries (festival lists, holidays). A method
   * that returns null, throws or is missing means the request goes to the server as before.
   */
  local?: LocalCalendar;
  /** Told when the local calendar gave no answer (null or a throw), with the method asked, before the server is asked. */
  onLocalMiss?: (miss: { method: string; error?: unknown }) => void;
}

let transport: ApiTransport | null = null;

export function configureApiClient(next: ApiTransport): void {
  transport = next;
  serverYearWheel.clear();
}

function current(): ApiTransport {
  if (!transport) throw new Error("configureApiClient() must run before any API request");
  return transport;
}

/** The unversioned API base (`…/api`) the app configured. */
export function apiBaseUrl(): string {
  return current().baseUrl;
}

/** The versioned data base (`…/api/v1`) the app configured. */
export function apiDataBaseUrl(): string {
  return current().dataBaseUrl;
}

export function get<T>(path: string): Promise<T> {
  return current().get<unknown>(path).then((body) => checkResponse<T>(path, body));
}

/**
 * Months other devices already worked out for the same place (`/v1/shared/month/{key}`): a plain
 * lookup the CDN keeps. A device that finds none computes the month itself and offers it here; the
 * server serves a month once three different devices sent the same bytes.
 */
export const sharedMonthStore: SharedMonthStore = {
  async get(key) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      const res = await fetch(`${apiDataBaseUrl()}/shared/month/${key}`, { signal: controller.signal });
      if (res.status === 404) return "miss";
      if (!res.ok) return "error";
      return (await res.json()) as Record<string, unknown>;
    } catch {
      return "error";
    } finally {
      clearTimeout(timer);
    }
  },
  put(key, body) {
    void fetch(`${apiDataBaseUrl()}/shared/month/${key}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body,
    }).catch(() => {});
  },
};

/** The app's own answer, or null (no local calendar, switched off, outside its years, or any failure). */
// `T` is the route's reply type; the engine method answers that route's shape (a union where one method serves several routes).
async function fromLocal<T>(ask: (local: LocalCalendar) => Promise<object | null>): Promise<T | null> {
  const local = transport?.local;
  if (!local) return null;
  let method = "?";
  // Records which method was asked, so a miss can be reported by name.
  const spy = new Proxy(local, {
    get(target, key, receiver) {
      const value: unknown = Reflect.get(target, key, receiver);
      if (typeof value !== "function") return value;
      method = String(key);
      return (...args: unknown[]) => {
        // kundali answers many routes: name the one that was asked.
        const route = (args[0] as { route?: unknown } | undefined)?.route;
        if (typeof route === "string") method = `${String(key)}:${route}`;
        return Reflect.apply(value, target, args) as unknown;
      };
    },
  });
  try {
    const answer = ((await ask(spy)) as T | null) ?? null;
    if (answer === null) transport?.onLocalMiss?.({ method });
    return answer;
  } catch (error) {
    transport?.onLocalMiss?.({ method, error });
    return null;
  }
}

export function appendLocation(path: string, location?: LocationParams): string {
  return current().appendLocation(path, location);
}

export function locationCacheKey(location?: LocationParams): string {
  return current().locationKey(location);
}

// ─── URL helpers ──────────────────────────────────────────────────────────────

function withParam(path: string, key: string, value: string): string {
  return `${path}${path.includes("?") ? "&" : "?"}${key}=${value}`;
}

export const withPanchangaCacheVersion = (path: string) => withParam(path, "cv", PANCHANGA_CACHE_VERSION);
export const withSaitCacheVersion = (path: string) => withParam(path, "sv", SAIT_CACHE_VERSION);
export const withGrahaCacheVersion = (path: string) => withParam(path, "gv", GRAHA_CACHE_VERSION);

/** Rule ids to leave out of a sait computation, as one stable query value. */
export const excludeParam = (excludeRules?: string[]) =>
  excludeRules && excludeRules.length > 0 ? [...new Set(excludeRules)].sort().join(",") : "";

/**
 * Snap raw GPS coordinates to the nearest named city in the GeoNames DB. The
 * backend always returns a city (no distance limit), so "use my location" can
 * resolve to a named place even when the point is far from any town.
 */
export const fetchNearestCity = (lat: number, lon: number, country?: string) => {
  const params = new URLSearchParams({ lat: String(lat), lon: String(lon) });
  if (country) params.set("country", country);
  return staticNearestCity(lat, lon, country)
    .then((r) => r ?? get<NearestCityResponse>(`/nepal/cities/nearest?${params.toString()}`))
    .then((r) => {
    rememberCity(r.city);
    return r;
  });
};

/**
 * A saved profile's janma (birth Moon) rashi — 1..12, matching
 * {@link RashifalSignBlock.id}. Send the stored era + civil parts; the API
 * resolves the instant.
 */
export function fetchJanmaRashi(moment: InstantQuery, birthTz: string) {
  const qs = appendBirthInstantParams(new URLSearchParams({ birth_tz: birthTz }), moment).toString();
  return fromLocal<JanmaRashi>((l) =>
    l.janma({ birth: { era: moment.inputEra, year: moment.year, month: moment.month, day: moment.day, clock: moment.clock, tz: birthTz } }),
  ).then((local) => local ?? get<JanmaRashi>(`/panchanga/rashifal/janma?${qs}`));
}

export const fetchPanchangaAtTime = (
  datetime: string,
  location?: LocationParams,
  options?: { ayanamsha?: string }
) => {
  const params = new URLSearchParams();
  params.set("datetime", datetime);
  if (options?.ayanamsha) params.set("ayanamsha", options.ayanamsha);
  const server = () =>
    get<PanchangaDay>(
      appendLocation(
        withPanchangaCacheVersion(`/panchanga/at-time?${params.toString()}`),
        location,
      ),
    );
  // A wall clock with no offset is the same moment as `jd` (that civil day, 0h UT) + `clock` on the observer's clock.
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}:\d{2}(?::\d{2})?)$/.exec(datetime.trim());
  if (!m || Number(m[1]) < 1583) return server();
  const jd = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000 + 2_440_587.5;
  return fromLocal<PanchangaDay>((l) => l.atTime({ jd, clock: m[4]!, ayanamsha: options?.ayanamsha }, location)).then(
    (local) => local ?? server(),
  );
};

export const seasonsKeys = {
  tropical: (location?: LocationParams) =>
    ["seasons", "tropical", calculationKey(), locationCacheKey(location)] as const,
};

export const fetchTropicalSeasons = (location?: LocationParams) =>
  fromLocal<TropicalSeasonsResponse>((l) => l.seasons(location)).then(
    (local) => local ?? get<TropicalSeasonsResponse>(appendLocation("/seasons/tropical", location)),
  );

export const vimshottariKeys = {
  atTime: (moment: InstantQuery, location?: LocationParams, ayanamsha?: string) =>
    [
      "vimshottari",
      instantCacheKey(moment),
      locationCacheKey(location),
      ayanamsha ?? "lahiri",
    ] as const,
};

export const fetchVimshottari = (
  moment: InstantQuery,
  location?: LocationParams,
  options?: { ayanamsha?: string; cycles?: number }
) => {
  const params = appendInstantParams(new URLSearchParams(), moment);
  if (options?.ayanamsha) params.set("ayanamsha", options.ayanamsha);
  if (options?.cycles != null) params.set("cycles", String(options.cycles));
  return fromLocal<VimshottariResponse>((l) =>
    l.kundali({ route: "vimshottari", moment: kundaliMoment(moment), cycles: options?.cycles, ayanamsha: options?.ayanamsha, era: moment.inputEra }, location),
  ).then((local) => local ?? get<VimshottariResponse>(appendLocation(`/kundali/vimshottari?${params.toString()}`, location)));
};

/** A moment as the device's kundali engine takes it. */
const kundaliMoment = (m: InstantQuery) => ({ era: m.inputEra, year: m.year, month: m.month, day: m.day, clock: m.clock });

export const fetchSait = (year: number, category: string, location?: LocationParams) =>
  fromLocal<SaitResponse>((l) => l.sait({ year, category }, location)).then(
    (local) =>
      local ??
      get<SaitResponse>(withSaitCacheVersion(appendLocation(`/nepal/sait/${year}/${category}`, location))),
  );

export const saitDetailKey = (
  year: number,
  category: string,
  location?: LocationParams,
  excludeRules?: string[],
  nakshatraMode?: string | null,
) =>
  [
    "sait",
    "detail",
    SAIT_CACHE_VERSION,
    calculationKey(),
    year,
    category,
    locationCacheKey(location),
    excludeParam(excludeRules),
    nakshatraMode && nakshatraMode !== "classical" ? nakshatraMode : "",
  ] as const;

export const saitPersonalizeKey = (
  year: number,
  category: string,
  location: LocationParams | undefined,
  birth: InstantQuery | null,
  birthTz: string,
  gender?: string | null,
) =>
  [
    "sait",
    "personalize",
    SAIT_CACHE_VERSION,
    calculationKey(),
    year,
    category,
    locationCacheKey(location),
    birth ? instantCacheKey(birth) : "",
    birthTz,
    gender ?? "",
  ] as const;

/** Annotate the year's general dates with a native verdict from a birth moment. */
export const fetchSaitPersonalize = (
  year: number,
  category: string,
  location: LocationParams | undefined,
  birth: InstantQuery,
  birthTz: string,
  gender?: string | null,
) => {
  let path = appendLocation(`/nepal/sait/${year}/${category}/personalize`, location);
  const params = appendBirthInstantParams(new URLSearchParams({ birth_tz: birthTz }), birth);
  if (gender) params.set("gender", gender);
  path = `${path}${path.includes("?") ? "&" : "?"}${params.toString()}`;
  return fromLocal<SaitPersonalizeResponse>((l) =>
    l.sait(
      { year, category, personalize: { moment: { era: birth.inputEra, year: birth.year, month: birth.month, day: birth.day, clock: birth.clock, tz: birthTz }, gender: gender ?? undefined } },
      location,
    ),
  ).then((local) => local ?? get<SaitPersonalizeResponse>(path));
};

export const fetchElementDay = (name: string, dateAd: string, location?: LocationParams) =>
  fromLocal<ElementDayResponse>((l) => l.element({ route: "day", name, date: dateAd, era: "ad" }, location)).then(
    (local) =>
      local ??
      get<ElementDayResponse>(
        appendLocation(
          withPanchangaCacheVersion(`/panchanga/element/${name}/day/${dateAd}?era=ad`),
          location,
        ),
      ),
  );

export const fetchAdToBs = (date: string) =>
  get<ConvertAdToBs>(`/convert/ad-to-bs/${date}`);

export const fetchBsToAd = (date: string) =>
  get<ConvertBsToAd>(`/convert/bs-to-ad/${date}`);

// Versioned like the other cacheable data: past BS years are served `immutable` by the
// CDN, so without `cv` a corrected adhik/kshaya answer would never replace the old one.
export const fetchSpecialMonths = (year: number) =>
  fromLocal<SpecialMonthsResponse>((l) => l.specialMonths({ year })).then(
    (local) => local ?? get<SpecialMonthsResponse>(withPanchangaCacheVersion(`/nepal/special-months/${year}`)),
  );

export const shadbalaKeys = {
  atTime: (moment: InstantQuery, location?: LocationParams) =>
    ["shadbala", "at-time", instantCacheKey(moment), locationCacheKey(location)] as const,
};

export const fetchShadbala = (moment: InstantQuery, location?: LocationParams) =>
  fromLocal<ShadbalaResponse>((l) => l.kundali({ route: "shadbala", moment: kundaliMoment(moment), era: moment.inputEra }, location)).then(
    (local) =>
      local ??
      get<ShadbalaResponse>(appendLocation(`/shadbala?${appendInstantParams(new URLSearchParams(), moment).toString()}`, location)),
  );

/** The full 300-combination reference catalog (Raman, Parts I-II). CDN-cached. */
export function fetchYogaReference(): Promise<YogaReferenceResponse> {
  return get<YogaReferenceResponse>(
    `/kundali/yogas/reference?v=${YOGA_REFERENCE_VERSION}`,
  );
}

/** Static graha/bhava reference content — same for every chart, fetched once
 * per session and cached by React Query / the CDN rather than being embedded
 * in every `/kundali/detail` response. */
export function fetchBhavaReference(): Promise<BhavaReferencePayload> {
  return get<BhavaReferencePayload>(
    `/kundali/reference/bhava?v=${BHAVA_REFERENCE_VERSION}`,
  );
}

export const kundaliDetailKeys = {
  atTime: (moment: InstantQuery, location?: LocationParams, ayanamsha?: string) =>
    [
      "kundali",
      "detail",
      instantCacheKey(moment),
      locationCacheKey(location),
      ayanamsha ?? "lahiri",
      // A chart never changes for one birth; only an engine change can alter it.
      // In the key, so the phone can keep a chart for good (staleTime Infinity).
      `ev${KUNDALI_ENGINE_VERSION}`,
    ] as const,
};

export const fetchKundaliDetail = (
  moment: InstantQuery,
  location?: LocationParams,
  options?: { ayanamsha?: string }
) => {
  const params = appendInstantParams(new URLSearchParams(), moment);
  if (options?.ayanamsha) params.set("ayanamsha", options.ayanamsha);
  params.set("ev", KUNDALI_ENGINE_VERSION);
  return fromLocal<KundaliDetailResponse>((l) =>
    l.kundali({ route: "detail", moment: kundaliMoment(moment), ayanamsha: options?.ayanamsha, era: moment.inputEra }, location),
  ).then((local) => local ?? get<KundaliDetailResponse>(appendLocation(`/kundali/detail?${params.toString()}`, location)));
};

export const fetchDashaChildren = (
  lord: string,
  start: string,
  end: string,
  system: DashaSystem = "vimshottari",
  /** The period's full length in years when birth cut it short (see `dashaFullYears`). */
  fullYears?: number,
) => {
  const params = new URLSearchParams({ lord, start, end, system });
  if (fullYears !== undefined) params.set("full_years", String(fullYears));
  return fromLocal<DashaExpandResponse>((l) => l.kundali({ route: "expand", lord, start, end, system, fullYears })).then(
    (local) => local ?? get<DashaExpandResponse>(`/kundali/dasha/expand?${params.toString()}`),
  );
};

export const milanKeys = {
  match: (
    boy: MilanPersonQuery,
    girl: MilanPersonQuery,
    ayanamsha?: string,
    lang?: string
  ) =>
    [
      "kundali",
      "milan",
      instantCacheKey(boy.moment),
      `${boy.lat ?? ""},${boy.lon ?? ""},${boy.timezone ?? ""}`,
      instantCacheKey(girl.moment),
      `${girl.lat ?? ""},${girl.lon ?? ""},${girl.timezone ?? ""}`,
      ayanamsha ?? "lahiri",
      lang ?? "ne",
    ] as const,
};

export const fetchKundaliMilan = (
  boy: MilanPersonQuery,
  girl: MilanPersonQuery,
  options?: { ayanamsha?: string; lang?: string }
) => {
  const params = new URLSearchParams();
  appendInstantParams(params, boy.moment, "boy_");
  appendInstantParams(params, girl.moment, "girl_");
  if (boy.lat != null) params.set("boy_lat", String(boy.lat));
  if (boy.lon != null) params.set("boy_lon", String(boy.lon));
  if (boy.timezone) params.set("boy_timezone", boy.timezone);
  if (girl.lat != null) params.set("girl_lat", String(girl.lat));
  if (girl.lon != null) params.set("girl_lon", String(girl.lon));
  if (girl.timezone) params.set("girl_timezone", girl.timezone);
  if (options?.ayanamsha) params.set("ayanamsha", options.ayanamsha);
  if (options?.lang) params.set("lang", options.lang);
  const person = (p: MilanPersonQuery) => ({ moment: kundaliMoment(p.moment), lat: p.lat, lon: p.lon, timezone: p.timezone });
  return fromLocal<KundaliMilanResponse>((l) =>
    l.kundali({ route: "milan", boy: person(boy), girl: person(girl), lang: options?.lang, ayanamsha: options?.ayanamsha }),
  ).then((local) => local ?? get<KundaliMilanResponse>(`/kundali/milan?${params.toString()}`));
};

// ─── Era-aware year listings ─────────────────────────────────────────────────

/**
 * `era`, `language` and the optional `year`, in that order — the order the
 * mobile app's offline downloads were saved under.
 */
export function eraQuery(era: Era = "bs", year?: number, language: Lang = normalizeLang()): string {
  // The language is the reader's UI language, never derived from the era: BS can be
  // read in English and AD in Nepali.
  const params = new URLSearchParams({ era, language });
  if (year != null) params.set("year", String(year));
  return params.toString();
}

export const fetchGrahaAstaYear = (year: number, location?: LocationParams, era: Era = "bs", language?: Lang) =>
  fromLocal<GrahaAstaResponse>((l) => l.gochar({ graha: "asta", year, era, language: language ?? normalizeLang() }, location)).then(
    (local) =>
      local ??
      get<GrahaAstaResponse>(
        appendLocation(
          withGrahaCacheVersion(`/nepal/graha-asta/year/${year}?${eraQuery(era, year, language)}`),
          location,
        ),
      ),
  );

export const fetchGrahaVakriYear = (year: number, location?: LocationParams, era: Era = "bs", language?: Lang) =>
  fromLocal<GrahaVakriResponse>((l) => l.gochar({ graha: "vakri", year, era, language: language ?? normalizeLang() }, location)).then(
    (local) =>
      local ??
      get<GrahaVakriResponse>(
        appendLocation(
          withGrahaCacheVersion(`/nepal/graha-vakri/year/${year}?${eraQuery(era, year, language)}`),
          location,
        ),
      ),
  );

export const fetchEclipseYear = (
  kind: "solar" | "lunar",
  year: number,
  location?: LocationParams,
  era: Era = "bs",
  language?: Lang,
) =>
  fromLocal<EclipseYearResponse>((l) => l.eclipse({ kind, year, era, language: language ?? normalizeLang() }, location)).then(
    (local) =>
      local ??
      get<EclipseYearResponse>(
        appendLocation(
          withGrahaCacheVersion(`/nepal/eclipse/${kind}/year/${year}?${eraQuery(era, year, language)}`),
          location,
        ),
      ),
  );

export const fetchPanchakYear = (year: number, location?: LocationParams, era: Era = "bs", language?: Lang) =>
  fromLocal<PanchakYearResponse>((l) => l.grahaYear({ kind: "panchak", year, era, language: language ?? normalizeLang() }, location)).then(
    (local) =>
      local ??
      get<PanchakYearResponse>(
        appendLocation(`/nepal/panchak/year/${year}?${eraQuery(era, year, language)}`, location),
      ),
  );

export const fetchYearSunTimes = (year: number, era: Era = "bs", location?: LocationParams, language?: Lang) =>
  fromLocal<SunYearResponse>((l) => l.yearSun({ year, era, language: language ?? normalizeLang() }, location)).then(
    (local) =>
      local ??
      get<SunYearResponse>(
        appendLocation(`/panchanga/year/${year}/sun?${eraQuery(era, year, language)}`, location),
      ),
  );

/** The nearest city's forecast; the server shares one cached copy with everyone in that city. */
export const fetchWeatherForecast = (location?: LocationParams) =>
  get<WeatherForecastResponse>(appendLocation("/weather/forecast", location));

export const weatherKeys = {
  forecast: (location?: LocationParams) => ["weather", "forecast", locationCacheKey(location)] as const,
};

/** The published first page is refreshed every 10 minutes; older than this, the timer has stopped. */
const NEWS_STATIC_MAX_AGE_S = 60 * 60;

/** One page of grouped publisher headlines; `cursor` is the previous page's `next_cursor`. */
export const fetchNewsFeed = async (params: NewsFeedParams = {}) => {
  // The first page of each language is republished to Cloudflare every 10 minutes
  // (scripts/publish-news.sh); categories and later pages still ask the server.
  const firstPage = !params.cursor && !params.category && (params.limit ?? 30) === 30 && (params.lang === "ne" || params.lang === "en");
  const published = firstPage ? await staticLiveJson<NewsFeedResponse>(`news/feed-${params.lang}.json`) : null;
  // A copy the timer stopped refreshing (a failed upload left Dec 20's news up for days) goes to the server.
  if (published && Date.now() / 1000 - published.fetched_at < NEWS_STATIC_MAX_AGE_S) return published;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v != null && v !== "") q.set(k, String(v));
  const qs = q.toString();
  return get<NewsFeedResponse>(`/news/feed${qs ? `?${qs}` : ""}`);
};

export const newsKeys = {
  feed: (lang?: string, category?: string) => ["news", "feed", lang ?? "", category ?? ""] as const,
};

/** One traded NEPSE scrip (`GET /v1/nepse/live`). */
export type NepseQuote = {
  symbol: string;
  name: string | null;
  ltp: number;
  change: number;
  percent: number;
  open: number;
  high: number;
  low: number;
  prev_close: number;
  volume: number;
  turnover: number;
};

/** The whole NEPSE market, read by the server every 30 s while trading is open. */
export type NepseLive = {
  as_of: string | null;
  date: string | null;
  fetched_at: number;
  market_open: boolean;
  turnover: number;
  volume: number;
  transactions: number;
  scrips: number;
  stocks: NepseQuote[];
  /** The server's feed stopped: no prices are sent and none may be shown. Older servers omit it. */
  stale?: boolean;
};

/** `[unix seconds, price, cumulative volume]`. */
export type NepseTick = [number, number, number];
/** `[YYYY-MM-DD, open, high, low, close, volume]`. */
export type NepseDay = [string, number, number, number, number, number];

export const fetchNepseLive = () => get<NepseLive>("/nepse/live");
export const fetchNepseIntraday = (symbol: string, date?: string) =>
  get<{ symbol: string; date: string; points: NepseTick[] }>(
    `/nepse/stocks/${encodeURIComponent(symbol)}/intraday${date ? `?date=${date}` : ""}`,
  );
export const fetchNepseDaily = (symbol: string) =>
  get<{ symbol: string; days: NepseDay[] }>(`/nepse/stocks/${encodeURIComponent(symbol)}/daily`);

/** `[symbol, close before the window, shares traded in it, rupees traded in it]`. */
export type NepsePeriodRow = [string, number | null, number, number];
export const fetchNepsePeriod = (days: number) =>
  get<{ days: number; from: string | null; rows: NepsePeriodRow[] }>(`/nepse/period?days=${days}`);

export const nepseKeys = {
  period: (days: number) => ["nepse", "period", days] as const,
  live: () => ["nepse", "live"] as const,
  intraday: (symbol: string) => ["nepse", "intraday", symbol] as const,
  daily: (symbol: string) => ["nepse", "daily", symbol] as const,
};

// ─── Cities ───────────────────────────────────────────────────────────────────

export const cityKeys = {
  search: (q: string, country?: string) => ["cities", "search", q, country ?? "all"] as const,
  popular: () => ["cities", "popular"] as const,
};

export const searchCities = (q: string, limit = 15, country?: string) => {
  const params = new URLSearchParams({ q, limit: String(limit) });
  if (country) params.set("country", country);
  return staticCitySearch(q, limit, country)
    .then((r) => r ?? get<CitiesSearchResponse>(`/nepal/cities/search?${params.toString()}`))
    .then((r) => {
    r.cities?.forEach(rememberCity);
    return r;
  });
};

// ─── Sait ─────────────────────────────────────────────────────────────────────

export const fetchSaitDetail = (
  year: number,
  category: string,
  location?: LocationParams,
  excludeRules?: string[],
  nakshatraMode?: string | null,
) => {
  let path = appendLocation(`/nepal/sait/${year}/${category}/detail`, location);
  const params = new URLSearchParams();
  const exclude = excludeParam(excludeRules);
  if (exclude) params.set("exclude", exclude);
  if (nakshatraMode && nakshatraMode !== "classical") params.set("nakshatra_mode", nakshatraMode);
  const qs = params.toString();
  if (qs) path = `${path}${path.includes("?") ? "&" : "?"}${qs}`;
  return fromLocal<SaitDetailResponse>((l) =>
    l.sait({ year, category, detail: { exclude: exclude ? exclude.split(",") : undefined, nakshatraMode: nakshatraMode ?? undefined } }, location),
  ).then((local) => local ?? get<SaitDetailResponse>(withSaitCacheVersion(path)));
};

export const fetchSaitMonthAll = async (
  year: number,
  month: number,
  location?: LocationParams,
): Promise<SaitMonthAllResponse> => {
  const data =
    (await fromLocal<SaitMonthAllResponse>((l) => l.sait({ year, month }, location))) ??
    (await get<SaitMonthAllResponse>(
      withSaitCacheVersion(appendLocation(`/nepal/sait/${year}/month/${month}`, location)),
    ));
  if (!data?.categories || typeof data.categories !== "object") {
    throw new Error(`Invalid sait response for ${year}/${month}`);
  }
  return data;
};

// ─── Gochar ───────────────────────────────────────────────────────────────────

export const fetchGocharIngress = (
  from: string,
  to: string,
  location?: LocationParams,
  options?: { level?: "pada" | "nakshatra" | "rashi" | "patro" | "udayast"; era?: Era },
) => {
  const params = new URLSearchParams();
  params.set("from", from);
  params.set("to", to);
  params.set("era", options?.era ?? "ad");
  params.set("level", options?.level ?? "pada");
  return fromLocal<GocharIngressResponse>((l) => l.gochar({ from, to, level: options?.level ?? "pada", era: options?.era ?? "ad" }, location)).then(
    (local) =>
      local ??
      get<GocharIngressResponse>(appendLocation(`/nepal/gochar/ingress?${params.toString()}`, location)),
  );
};



// ─── Meta ─────────────────────────────────────────────────────────────────────

/**
 * GET stored binary data from the unversioned base: the event-index and Chebyshev batches the apps
 * ask for when a date is outside the years they carry (`/v1/siddhanta/index`, `/v1/drik/cheb`, ...).
 * Same errors and timeout as every other request.
 */
export function getBytes(path: string, signal?: AbortSignal): Promise<Uint8Array> {
  return requestBytes(`${current().baseUrl}${path}`, path, { signal, timeoutMs: 15_000 });
}

/** Host-owned year bounds and cache version — not mirrored in the client. */
export const fetchPatroCapabilities = async (): Promise<PatroApiLimits> => {
  return requestJson<PatroApiLimits>(current().baseUrl, "/meta/capabilities");
};

// ─── Day panchanga ────────────────────────────────────────────────────────────

export const fetchCivilTimeline = (date: string, era: Era = "ad", location?: LocationParams) =>
  fromLocal<{ civil_timeline: CivilTimeline }>((l) => l.day({ date, era, detail: false, civil: true }, location)).then(
    (local) =>
      local ??
      get<{ civil_timeline: CivilTimeline }>(
        appendLocation(
          withPanchangaCacheVersion(`/panchanga/${date}?era=${era}&detail=false&civil=true`),
          location,
        ),
      ),
  ).then((r) => r.civil_timeline);

// ─── Gochar and graha detail ──────────────────────────────────────────────────

export const gocharKeys = {
  day: (jdUt: number, location?: LocationParams) =>
    ["gochar", "jd", jdUt, locationCacheKey(location)] as const,
  dayLegacy: (date: string, era: string, location?: LocationParams) =>
    ["gochar", date, era, locationCacheKey(location)] as const,
  ingress: (from: string, to: string, level: string, location?: LocationParams) =>
    ["gochar", "ingress", from, to, level, locationCacheKey(location)] as const,
  ingressEra: (from: string, to: string, level: string, era: string, location?: LocationParams) =>
    ["gochar", "ingress", from, to, level, era, locationCacheKey(location)] as const,
};

export const fetchGochar = (date: string, era: Era = "ad", location?: LocationParams) =>
  fromLocal<GocharResponse>((l) => l.gochar({ date, era }, location)).then(
    (local) => local ?? get<GocharResponse>(appendLocation(`/nepal/gochar/${date}?era=${era}`, location)),
  );

export const grahaDetailKeys = {
  sthiti: (dateKey: string, apiEra: string, location?: LocationParams) =>
    ["graha", "sthiti", GRAHA_CACHE_VERSION, apiEra, dateKey, locationCacheKey(location)] as const,
  asta: (year: number, location?: LocationParams, era: string = "bs", language: Lang = normalizeLang()) =>
    ["graha", "asta", GRAHA_CACHE_VERSION, era, language, year, locationCacheKey(location)] as const,
  vakri: (year: number, location?: LocationParams, era: string = "bs", language: Lang = normalizeLang()) =>
    ["graha", "vakri", GRAHA_CACHE_VERSION, era, language, year, locationCacheKey(location)] as const,
  eclipse: (
    kind: "solar" | "lunar",
    year: number,
    location?: LocationParams,
    era: string = "bs",
    language: Lang = normalizeLang(),
  ) => ["graha", "eclipse", GRAHA_CACHE_VERSION, kind, era, language, year, locationCacheKey(location)] as const,
};

export const fetchGrahaSthiti = (dateKey: string, location?: LocationParams, apiEra: Era = "ad") =>
  fromLocal<GrahaSthitiResponse>((l) => l.gochar({ sthiti: dateKey, era: apiEra }, location)).then(
    (local) =>
      local ??
      get<GrahaSthitiResponse>(
        appendLocation(withGrahaCacheVersion(`/nepal/graha-sthiti/${dateKey}?era=${apiEra}`), location),
      ),
  );

export const panchakKeys = {
  year: (year: number, location?: LocationParams, era: string = "bs", language: Lang = normalizeLang()) =>
    ["panchak", era, language, year, locationCacheKey(location)] as const,
};

export const saitKeys = {
  years: () => ["sait", "years"] as const,
  entries: (year: number, category: string, location?: LocationParams) =>
    ["sait", SAIT_CACHE_VERSION, calculationKey(), year, category, locationCacheKey(location)] as const,
};



// ─── Holidays and festivals ───────────────────────────────────────────────────
// `language` is always sent: it is the UI language (default: the live one), never
// the era's — English festival names for a BS year, Nepali ones for AD.

// Lunar festival dates follow the observer outside Nepal (the tithi can reach
// sunrise / madhyahna a civil day apart), so pass the location to get that
// city's dates. Omitted, the URL is the national (Kathmandu) listing.
const withFestivalLocation = (path: string, location?: LocationParams) =>
  location ? appendLocation(path, location) : path;

/** Kathmandu (the national listing): no place, or the default city's id. */
const isNationalPlace = (location?: LocationParams) => !location || Number(location.city_id) === 1283240;

export const fetchHolidays = async (
  year: number,
  era: Era = "bs",
  location?: LocationParams,
  language: Lang = normalizeLang(),
): Promise<HolidaysResponse> =>
  (await fromLocal<HolidaysResponse>((l) => l.holidays({ year, era, language }, location))) ??
  (isNationalPlace(location) ? await staticFestivalYear<HolidaysResponse>("holidays", era, year, language) : null) ??
  get<HolidaysResponse>(
    withPanchangaCacheVersion(
      withFestivalLocation(`/nepal/holidays?year=${year}&era=${era}&language=${language}`, location),
    ),
  );

export const fetchFestivals = (
  year: number,
  options: { era?: Era; language?: Lang; month?: number; location?: LocationParams } = {},
) => {
  const era = options.era ?? "bs";
  const language = options.language ?? normalizeLang();
  let path = `/nepal/festivals?year=${year}&era=${era}&language=${language}`;
  if (options.month != null) path += `&month=${options.month}`;
  const month = options.month ?? undefined;
  return fromLocal<FestivalsResponse>((l) => l.festivals({ year, era, month, language }, options.location)).then(
    async (local) =>
      local ??
      (month === undefined && isNationalPlace(options.location)
        ? await staticFestivalYear<FestivalsResponse>("festivals", era, year, language)
        : null) ??
      get<FestivalsResponse>(withPanchangaCacheVersion(withFestivalLocation(path, options.location))),
  );
};

// ─── Panchanga elements ───────────────────────────────────────────────────────

export const elementKeys = {
  list: () => ["element", "list"] as const,
  spans: (name: string, range: ElementSpanRange, location?: LocationParams, language: Lang = normalizeLang()) =>
    ["element", "spans", name, range.era, language, range.year, range.month, locationCacheKey(location)] as const,
  month: (name: string, bsYear: number, bsMonth: number, location?: LocationParams) =>
    ["element", "month", name, bsYear, bsMonth, locationCacheKey(location)] as const,
  day: (name: string, date: string, location?: LocationParams) =>
    ["element", "day", name, date, locationCacheKey(location)] as const,
};

export const fetchElementSpans = (
  name: string,
  range: ElementSpanRange,
  location?: LocationParams,
  language: Lang = normalizeLang(),
): Promise<ElementSpansResponse> => {
  // The era middleware turns era + year + month into the JD span server-side.
  const query = new URLSearchParams({
    era: range.era,
    language,
    year: String(range.year),
    month: String(range.month),
  });
  return fromLocal<ElementSpansResponse>((l) =>
    l.element({ route: "spans", name, era: range.era, year: range.year, month: range.month, language }, location),
  ).then(
    (local) =>
      local ??
      get<ElementSpansResponse>(
        appendLocation(
          withPanchangaCacheVersion(`/panchanga/element/${name}/spans?${query.toString()}`),
          location,
        ),
      ),
  );
};

// ─── Vastu ────────────────────────────────────────────────────────────────────

export async function fetchVastuSketch(
  body: VastuSketchRequest,
  signal?: AbortSignal,
): Promise<VastuSketchResponse> {
  const path = "/vastu/sketch";
  const res = await fetchBuffered(`${current().dataBaseUrl}${path}`, path, {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await apiErrorFrom(res, path);
  return res.json();
}

// ─── Kundali report (NDJSON stream) ───────────────────────────────────────────

function parseNdjsonLines(text: string, onRecord: (record: ReportRecord) => void) {
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (line) onRecord(JSON.parse(line) as ReportRecord);
  }
}

/** A whole report is ~200 KB; past 4 MiB the stream is wrong, not long. */
const REPORT_MAX_BYTES = 4 * 1024 * 1024;
/** The body must finish this long after the headers arrived (fetchWithTimeout stops timing at the headers). */
const REPORT_BODY_TIMEOUT_MS = 60_000;

/**
 * Hands each NDJSON record to `onRecord` as it arrives, counting the bytes as they come. Every runtime the
 * apps run on streams the body (browsers, and the app's fetch, which Expo installs from expo/fetch). A
 * body without a stream cannot be measured while it is read, so it is read only when it declares a size
 * under the cap (fetch stops at the declared length).
 */
async function consumeNdjsonResponse(res: Response, onRecord: (record: ReportRecord) => void, path: string) {
  if (res.body && typeof res.body.getReader === "function") {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let total = 0;
    let timedOut = false;
    // A server that stalls or drips the body would otherwise hold the page (and the buffer) forever.
    const timer = setTimeout(() => {
      timedOut = true;
      void reader.cancel().catch(() => undefined);
    }, REPORT_BODY_TIMEOUT_MS);
    const flush = (chunk: string, final = false) => {
      buffer += chunk;
      let nl: number;
      while ((nl = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (line) onRecord(JSON.parse(line) as ReportRecord);
      }
      if (final && buffer.trim()) {
        onRecord(JSON.parse(buffer.trim()) as ReportRecord);
        buffer = "";
      }
    };
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (timedOut) throw new TimeoutError(path, REPORT_BODY_TIMEOUT_MS);
        if (done) break;
        total += value.byteLength;
        if (total > REPORT_MAX_BYTES) {
          void reader.cancel().catch(() => undefined);
          throw new NetworkError(path, undefined, `Report too large: ${path}`);
        }
        flush(decoder.decode(value, { stream: true }));
      }
      flush(decoder.decode(), true);
    } finally {
      clearTimeout(timer);
    }
    return;
  }
  const declared = Number(res.headers.get("content-length"));
  if (!(declared > 0 && declared <= REPORT_MAX_BYTES)) throw new NetworkError(path, undefined, `Report too large: ${path}`);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const text = await Promise.race([
    res.text(),
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new TimeoutError(path, REPORT_BODY_TIMEOUT_MS)), REPORT_BODY_TIMEOUT_MS);
    }),
  ]).finally(() => clearTimeout(timer));
  parseNdjsonLines(text, onRecord);
}

export async function streamKundaliReport(
  moment: InstantQuery,
  location: LocationParams | undefined,
  options: { ayanamsha?: string; lang?: string; force?: boolean } | undefined,
  onRecord: (record: ReportRecord) => void,
  signal?: AbortSignal,
): Promise<{ fromCache: boolean }> {
  const params = appendInstantParams(new URLSearchParams(), moment);
  if (options?.ayanamsha) params.set("ayanamsha", options.ayanamsha);
  if (options?.lang) params.set("lang", options.lang);
  if (options?.force) params.set("force", "true");
  const path = appendLocation(`/kundali/report?${params.toString()}`, location);
  // `force` asks the server to rebuild its cached copy; the device always builds it fresh.
  const local = await fromLocal<{ records: ReportRecord[] }>((l) =>
    l.kundali({ route: "report", moment: kundaliMoment(moment), ayanamsha: options?.ayanamsha, language: options?.lang }, location),
  );
  if (local && !signal?.aborted) {
    for (const record of local.records) onRecord(record);
    return { fromCache: false };
  }

  const res = await fetchWithTimeout(`${current().dataBaseUrl}${path}`, path, {
    signal,
    headers: { Accept: "application/x-ndjson" },
  });
  if (!res.ok) throw await apiErrorFrom(res, path);

  const fromCache = res.headers.get("X-Report-Cache") === "hit";
  await consumeNdjsonResponse(res, onRecord, path);
  return { fromCache };
}



// ─── Rashifal ─────────────────────────────────────────────────────────────────
// The day is passed as query params because the apps address a day
// differently: the website by era-aware day state (era, language, input date),
// the app by an AD civil date (`date`, `era=ad`). Without an explicit era the
// API reads a bare date as BS, which silently returns a rashifal ~57 years off.

/** The day a rashifal request names, in the local calendar's terms: the page's own state, as the server reads it. */
function namedRashifalDay(params: URLSearchParams) {
  const num = (key: string) => (params.get(key) ? Number(params.get(key)) : undefined);
  const date = params.get("date") ?? undefined;
  const jd = num("jd");
  const year = num("year");
  const month = num("month");
  const dayOfMonth = num("day");
  return {
    date,
    jd,
    year,
    month,
    day: dayOfMonth,
    inputEra: params.get("inputEra") ?? params.get("input_era") ?? undefined,
    today: date === undefined && jd === undefined && year === undefined,
    era: params.get("era") ?? undefined,
    language: params.get("language") ?? undefined,
  };
}

export function fetchRashifalForDay(day: URLSearchParams, period: RashifalPeriod, location?: LocationParams) {
  const params = new URLSearchParams(day);
  params.set("period", period);
  return fromLocal<RashifalBlock>((l) => l.rashifal({ ...namedRashifalDay(params), period }, location)).then(
    (local) =>
      local ??
      get<RashifalBlock>(
        appendLocation(withPanchangaCacheVersion(`/panchanga/rashifal?${params.toString()}`), location),
      ),
  );
}

export function fetchPersonalRashifalForDay(
  day: URLSearchParams,
  period: RashifalPeriod,
  birth: { moment: InstantQuery; birthLat: number; birthLon: number; birthTz: string },
  location?: LocationParams,
) {
  const params = new URLSearchParams(day);
  params.set("period", period);
  params.set("birth_lat", String(birth.birthLat));
  params.set("birth_lon", String(birth.birthLon));
  params.set("birth_tz", birth.birthTz);
  appendBirthInstantParams(params, birth.moment);
  const m = birth.moment;
  return fromLocal<RashifalPersonal>((l) =>
    l.personalRashifal(
      { ...namedRashifalDay(params), period, birth: { era: m.inputEra, year: m.year, month: m.month, day: m.day, clock: m.clock, tz: birth.birthTz }, birthLat: birth.birthLat, birthLon: birth.birthLon },
      location,
    ),
  ).then(
    (local) =>
      local ??
      get<RashifalPersonal>(
        appendLocation(
          withPanchangaCacheVersion(`/panchanga/rashifal/personal?${params.toString()}`),
          location,
        ),
      ),
  );
}

// ─── Month calendar ───────────────────────────────────────────────────────────

/**
 * One month of the calendar grid, as the server sends it. Each app turns the
 * rows into its own CalendarDay (they differ in which day number they show for
 * an AD month), so this returns the raw rows.
 */
export const fetchMonthCalendarRaw = async (
  year: number,
  month: number,
  location?: LocationParams,
  options?: {
    era?: Era;
    /** UI language for the response labels; defaults to the live one (never the era's). */
    language?: Lang;
    full?: boolean;
    clock?: string;
    excludeInternational?: boolean;
    slim?: boolean;
  },
) => {
  const era = options?.era ?? "bs";
  const language = options?.language ?? normalizeLang();
  // Year/month live in the path — not in the query, so the era middleware does
  // not run to_jd() on mirrored params (that returned 400 for some BBS months).
  const params = new URLSearchParams();
  if (options?.full !== false) params.set("full", "true");
  params.set("era", era);
  params.set("language", language);
  if (options?.clock) params.set("clock", options.clock);
  if (options?.excludeInternational) params.set("exclude_international", "true");
  // With the full embed: only the per-day blocks a month view reads (see apps/api/services/panchanga/payload_slim.py).
  if (options?.slim && options?.full !== false) params.set("slim", "true");
  const base =
    era === "ad"
      ? `/panchanga/ad/${year}/${month}`
      : era === "bc"
        ? `/panchanga/bc/${year}/${month}`
        : `/panchanga/${year}/${month}`;
  // The BS grid, lite or with each day's panchanga (full, slim), is made from the sky the app carries.
  const local =
    !options?.clock
      ? await fromLocal<MonthCalendar & { calendar: RawMonthDay[] }>((l) =>
          l.month(
            { year, month, era, language, excludeInternational: options?.excludeInternational, full: options?.full !== false, slim: options?.slim === true },
            location,
          ),
        )
      : null;
  return (
    local ??
    get<MonthCalendar & { calendar: RawMonthDay[] }>(
      appendLocation(withPanchangaCacheVersion(`${base}?${params.toString()}`), location),
    )
  );
};

// ─── Year wheel ───────────────────────────────────────────────────────────────

export const yearWheelKeys = {
  year: (year: number, location?: LocationParams, era: Era = "bs", month?: number) =>
    ["panchanga", "year-wheel", PANCHANGA_CACHE_VERSION, era, year, locationCacheKey(location), ...(month ? [month] : [])] as const,
};

/**
 * The slim whole-year payload the wheel draws from (`wheel=true`): each day
 * once, trimmed to wheel state, months as metadata only. This exact URL is the
 * key the app's offline download stores the year under.
 */
export const yearWheelRequestPath = (year: number, location?: LocationParams, era: Era = "bs") =>
  appendLocation(
    withPanchangaCacheVersion(
      `/panchanga/year/${year}?wheel=true${era === "bs" || era === "bbs" ? `&era=${era}` : ""}`,
    ),
    location,
  );

/** The server's whole-year answer, kept so twelve month asks past the device's range cost one request. */
const serverYearWheel = new Map<string, Promise<YearWheelCalendar>>();

/** One BS month cut out of a whole-year wheel payload. */
function monthOfYearWheel(year: YearWheelCalendar, month: number): YearWheelCalendar {
  const months = [...year.months].sort((a, b) => a.month_bs - b.month_bs);
  const skipped = months.filter((m) => m.month_bs < month).reduce((n, m) => n + m.month_length, 0);
  const meta = months.find((m) => m.month_bs === month);
  const length = meta?.month_length ?? 0;
  return { ...year, year_length: length, months: meta ? [meta] : [], calendar: year.calendar.slice(skipped, skipped + length) };
}

/**
 * The slim whole-year payload (or, with `month`, only that BS month: what the wheel's window needs).
 * The device answers from its own data first; only a year it cannot answer goes to the server.
 */
export const fetchYearWheelCalendar = (year: number, location?: LocationParams, era: Era = "bs", month?: number) =>
  fromLocal<YearWheelCalendar>((l) => l.yearWheel({ year, era, month }, location)).then((local) => {
    if (local) return local;
    const path = yearWheelRequestPath(year, location, era);
    if (!month) return get<YearWheelCalendar>(path);
    let whole = serverYearWheel.get(path);
    if (!whole) {
      whole = get<YearWheelCalendar>(path);
      serverYearWheel.set(path, whole);
      whole.catch(() => serverYearWheel.delete(path));
    }
    return whole.then((y) => monthOfYearWheel(y, month));
  });

// ─── Endpoints only one app calls so far ─────────────────────────────────────
// Kept here anyway so every endpoint is written once; the other app can use them.

export const fetchPopularCities = () =>
  get<{ count: number; cities: City[] }>("/nepal/cities/popular").then((r) => {
    r.cities?.forEach(rememberCity);
    return r;
  });

export const fetchNepalPanchanga = (dateAd: string, location?: LocationParams) =>
  get<PanchangaDay>(
    appendLocation(`/nepal/panchanga/${dateAd}?era=ad`, location)
  );

export const fetchGocharJd = (jdUt: number, location?: LocationParams) =>
  fromLocal<GocharResponse>((l) => l.gochar({ jd: jdUt }, location)).then(
    (local) => local ?? get<GocharResponse>(appendLocation(`/nepal/gochar/jd/${jdUt}`, location)),
  );

/** Ephemeris panchanga at observer-local `clock` on civil day `jd_ut` (0h UT). */
export const fetchPanchangaAtTimeJd = (
  jdUt: number,
  clock: string,
  location?: LocationParams,
  options?: { ayanamsha?: string },
) => {
  const params = new URLSearchParams();
  params.set("jd", String(jdUt));
  params.set("clock", clock);
  if (options?.ayanamsha) params.set("ayanamsha", options.ayanamsha);
  const server = () =>
    get<PanchangaDay>(
      appendLocation(
        withPanchangaCacheVersion(`/panchanga/at-time?${params.toString()}`),
        location,
      ),
    );
  // An ayanamsha is a Drik choice: the device reads the Drik sky in the one asked for.
  return fromLocal<PanchangaDay>((l) => l.atTime({ jd: jdUt, clock, ayanamsha: options?.ayanamsha }, location)).then((local) => local ?? server());
};

export const fetchCalendarHeader = (year: number, month: number) =>
  get<CalendarHeader>(`/calendar/header/${year}/${month}`);

// ─── Patro ────────────────────────────────────────────────────────────────────

export const patroKeys = {
  month: (year: number, month: number) => ["patro", "month", year, month] as const,
};

export const fetchPatroMonth = (year: number, month: number) =>
  fromLocal<PatroMonth>((l) => l.patro({ year, month })).then(
    (local) => local ?? get<PatroMonth>(withPanchangaCacheVersion(`/nepal/patro/${year}/${month}`)),
  );

// ─── Holidays & Festivals ─────────────────────────────────────────────────────

export const holidayKeys = {
  holidays: (year: number, era: Era = "bs", location?: LocationParams, language: Lang = normalizeLang()) =>
    ["holidays", calculationKey(), era, language, year, locationCacheKey(location)] as const,
  festivals: (
    year: number,
    era: Era = "bs",
    month?: number,
    location?: LocationParams,
    language: Lang = normalizeLang(),
  ) =>
    month != null
      ? (["festivals", calculationKey(), era, language, year, month, locationCacheKey(location)] as const)
      : (["festivals", calculationKey(), era, language, year, locationCacheKey(location)] as const),
  upcoming: (days = 90, limit = 15, holidaysOnly = false, location?: LocationParams) =>
    ["festivals", "upcoming", calculationKey(), days, limit, holidaysOnly, locationCacheKey(location)] as const,
};

/** Next festivals from today (observer TZ), across the BS-year boundary. */
export const fetchUpcomingFestivals = (
  days = 90,
  limit = 15,
  holidaysOnly = false,
  location?: LocationParams,
) => {
  const params = new URLSearchParams({
    days: String(days),
    limit: String(limit),
  });
  if (holidaysOnly) params.set("holidays_only", "true");
  return fromLocal<UpcomingFestivalsResponse>((l) => l.upcoming({ days, limit, holidaysOnly }, location)).then(
    (local) => local ?? get<UpcomingFestivalsResponse>(withFestivalLocation(`/nepal/festivals/upcoming?${params}`, location)),
  );
};

export const fetchSaitYears = () => get<{ years: number[] }>("/nepal/sait/years");

export const saitMonthAllKey = (year: number, month: number, location?: LocationParams) =>
  ["sait", "month-all", SAIT_CACHE_VERSION, calculationKey(), year, month, locationCacheKey(location)] as const;

export const fetchSaitAbout = () => get<SaitAboutResponse>("/nepal/sait/about");

export const fetchSaitAboutCategory = (category: string) =>
  get<SaitAboutCategory>(`/nepal/sait/${category}/about`);

export const fetchElements = () =>
  fromLocal<{ elements: ElementInfo[] }>((l) => l.element({ route: "list" })).then(
    (local) => local ?? get<{ elements: ElementInfo[] }>(withPanchangaCacheVersion("/panchanga/elements")),
  ).then((r) => r.elements);

export const fetchElementMonth = (
  name: string,
  bsYear: number,
  bsMonth: number,
  location?: LocationParams,
) =>
  fromLocal<ElementMonthResponse>((l) => l.element({ route: "month", name, year: bsYear, month: bsMonth }, location)).then(
    (local) =>
      local ??
      get<ElementMonthResponse>(
        appendLocation(
          withPanchangaCacheVersion(`/panchanga/element/${name}/month/${bsYear}/${bsMonth}`),
          location,
        ),
      ),
  );

// ─── Convertor ────────────────────────────────────────────────────────────────

export const convertorKeys = {
  adToBs: (date: string) => ["convert", "ad-to-bs", date] as const,
  bsToAd: (date: string) => ["convert", "bs-to-ad", date] as const,
};

// ─── Kundali ──────────────────────────────────────────────────────────────────

export const kundaliKeys = {
  udaya: (date: string, era: string, location?: LocationParams) =>
    ["kundali", "udaya", date, era, locationCacheKey(location)] as const,
  atTime: (datetime: string, location?: LocationParams, ayanamsha?: string) =>
    ["kundali", "at-time", datetime, locationCacheKey(location), ayanamsha ?? "lahiri"] as const,
};

export const fetchKundali = (
  date: string,
  era: "bs" | "ad" = "ad",
  location?: LocationParams
) =>
  fromLocal<KundaliResponse>((l) => l.kundali({ route: "day", date, era }, location)).then(
    (local) => local ?? get<KundaliResponse>(appendLocation(`/kundali/${date}?era=${era}`, location)),
  );

// Bump when year sun-times payload logic changes (invalidates React Query + IDB).
export const SUN_YEAR_DATA_VERSION = 16;

export const sunYearKeys = {
  year: (year: number, era: Era, location?: LocationParams) =>
    ["sun-times", "year", SUN_YEAR_DATA_VERSION, era, year, locationCacheKey(location)] as const,
};

/** Date key + API era for graha-sthiti — positive y/m/d in the path, era on the query. */
export function grahaSthitiRequestForDisplay(
  displayEra: Era,
  dateAd: string,
  dateParts?: Pick<EraDateParts, "vikram" | "gregorian"> | null,
): { dateKey: string; apiEra: Era } {
  if (displayEra === "ad" || displayEra === "bc") {
    const g = dateParts?.gregorian;
    if (g?.year && g.month && g.day) {
      return {
        dateKey: `${String(g.year).padStart(4, "0")}-${String(g.month).padStart(2, "0")}-${String(g.day).padStart(2, "0")}`,
        apiEra: g.era,
      };
    }
    return { dateKey: dateAd, apiEra: displayEra };
  }
  const v = dateParts?.vikram;
  if (v?.year && v.month && v.day && (v.era === "bs" || v.era === "bbs")) {
    return {
      dateKey: `${v.year}-${String(v.month).padStart(2, "0")}-${String(v.day).padStart(2, "0")}`,
      apiEra: v.era,
    };
  }
  return { dateKey: dateAd, apiEra: displayEra };
}

/**
 * Day payloads are requested `slim=true`: the server leaves out the per-day
 * rashifal block (the rashifal screens load their own) and every `detail` key
 * identical to the top-level one, naming those in `detail_shared` — about half
 * the bytes to download and parse. This copies them back (same objects, no
 * extra memory), so `detail.muhurta` etc. read exactly as before. The list is
 * kept so a persisted copy can be written slim again ({@link unlinkDayDetail})
 * and re-linked when read back. A payload without it (an older offline
 * download) passes through as is. Safe to call more than once.
 */
export function relinkDayDetail<T extends PanchangaDay>(day: T): T {
  const shared = sharedDetailKeys(day);
  if (!shared || !day.detail) return day;
  const detail = day.detail;
  // Copies by name: the server's `detail_shared` list says which top-level blocks the slim detail left out.
  for (const key of shared) if (key in day) Reflect.set(detail, key, Reflect.get(day, key));
  return day;
}

/**
 * The slim form of a re-linked day, for writing to disk: `JSON.stringify` would
 * otherwise write every shared block twice (top level and `detail`). Returns
 * the day itself when it was not re-linked.
 */
export function unlinkDayDetail<T>(day: T): T {
  const shared = sharedDetailKeys(day);
  if (!shared || !isObject(day) || !isObject(day.detail)) return day;
  const drop = new Set(shared);
  const detail: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(day.detail)) if (!drop.has(k)) detail[k] = v;
  return { ...day, detail };
}

function isObject(value: unknown): value is { [key: string]: unknown } {
  return typeof value === "object" && value !== null;
}

function sharedDetailKeys(day: unknown): string[] | null {
  if (!isObject(day)) return null;
  const shared = day.detail_shared;
  return Array.isArray(shared) ? shared.filter((k): k is string => typeof k === "string") : null;
}

/**
 * A day the page names by its own state (today, a Julian Day, or a typed date), made from the sky the app
 * carries; null when the device cannot answer it (the page then asks the server). `era` is the era the
 * answer is shown in, `inputEra` the one a typed date is written in.
 */
export const fetchPanchangaDayLocal = (
  q: { date?: string; inputEra?: string; jd?: number; today?: boolean; era: string; language?: string; midnight?: boolean },
  location?: LocationParams,
) =>
  fromLocal<PanchangaDay>((l) => l.day({ ...q, detail: true, slim: true, festivals: true }, location)).then((local) =>
    local ? relinkDayDetail(local) : null,
  );

/** The at-time answer for a clock on a named civil day (as {@link fetchPanchangaDayLocal} names it), or null for the server. */
export const fetchPanchangaAtTimeLocal = (
  q: { date?: string; inputEra?: string; jd?: number; today?: boolean; clock: string; era?: string; language?: string; ayanamsha?: string },
  location?: LocationParams,
) => fromLocal<PanchangaDay>((l) => l.atTime(q, location));

export const fetchPanchanga = (date: string, era: "bs" | "ad" = "bs", location?: LocationParams) =>
  fromLocal<PanchangaDay>((l) => l.day({ date, era, detail: true, slim: true, festivals: true }, location)).then((local) =>
    local
      ? relinkDayDetail(local)
      : get<PanchangaDay>(
          appendLocation(
            withPanchangaCacheVersion(`/panchanga/${date}?era=${era}&festivals=true&detail=true&slim=true`),
            location,
          ),
        ).then(relinkDayDetail),
  );

/**
 * The same day with its moving angas (tithi, nakshatra, yoga, karana, rashi,
 * lagna, balam, panchaka) read at local midnight — the दिन-रात (Calendar Day)
 * view. Date properties stay tied to the date.
 */
export const fetchPanchangaAtMidnight = (date: string, era: "bs" | "ad" = "ad", location?: LocationParams) =>
  fromLocal<PanchangaDay>((l) => l.day({ date, era, detail: true, slim: true, festivals: true, midnight: true }, location)).then((local) =>
    local
      ? relinkDayDetail(local)
      : get<PanchangaDay>(
          appendLocation(
            withPanchangaCacheVersion(`/panchanga/${date}?era=${era}&festivals=true&detail=true&reference=midnight&slim=true`),
            location,
          ),
        ).then(relinkDayDetail),
  );

// ─── Rashifal ────────────────────────────────────────────────────────────────

export const rashifalKeys = {
  block: (dateAd: string, period: RashifalPeriod, loc?: LocationParams) =>
    ["rashifal", PANCHANGA_CACHE_VERSION, dateAd, period, locationCacheKey(loc)] as const,
  personal: (
    dateAd: string,
    period: RashifalPeriod,
    profileId: string,
    loc?: LocationParams,
    birthKey?: string,
  ) =>
    [
      "rashifal",
      "personal",
      PANCHANGA_CACHE_VERSION,
      dateAd,
      period,
      profileId,
      birthKey ?? "",
      locationCacheKey(loc),
    ] as const,
};
