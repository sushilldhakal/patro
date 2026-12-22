// The calendar a phone or browser answers by itself: the festival routes made from the bundled sky
// (see festival-payloads.ts). An app builds one with its own sky loader and off switch and hands it
// to the API client; every method returns null rather than throwing, and null means "ask the server".
// The payload code and the rule book load on first use (a dynamic import), never at launch.
import { drikAyanamshaOf, type DrikAyanamsha } from "../astronomy/ayanamsha-modes";
import type { Sky, SkySystem } from "../astronomy/sky";
import type { FestivalPlace, FestivalSkies } from "./festival-payloads";
import type { ElementDayResponse, ElementMonthResponse, ElementSpansResponse, FestivalsResponse, HolidaysResponse, PanchangaDay, UpcomingFestivalsResponse } from "../api-types";
import type { ElementsList } from "../panchanga/engine/element";
import type { SkyGregorianMonthPayload, SkyMonthPayload } from "../astronomy/sky-month";
import type { FullMonthPayload } from "../panchanga/engine/month-full";
import { skyNotice } from "../astronomy/sky-notice";

/** A month as devices share it: without the caller's location echo and language. */
type SharedMonth = Omit<SkyMonthPayload, "location" | "language">;
type SharedGregorianMonth = Omit<SkyGregorianMonthPayload, "location" | "language">;
export type LiteMonthPayload = SkyMonthPayload | SkyGregorianMonthPayload;

/** The place fields a request carries (the API client's LocationParams). */
export interface LocalPlaceQuery {
  city_id?: number;
  city?: string;
  lat?: number;
  lon?: number;
  timezone?: string;
}

export interface LocalListingQuery {
  year: number;
  era: string;
  month?: number;
  tradition?: string;
  language?: string;
}

export interface LocalMonthQuery {
  year: number;
  month: number;
  era: string;
  excludeInternational?: boolean;
  language?: string;
  /** `full=true`: every row carries the day's panchanga (Surya only; null for the server otherwise). */
  full?: boolean;
  /** `slim=true` with `full`: the blocks a month view does not read are left out. */
  slim?: boolean;
}

/** The day a rashifal reads (the same ways a day is named) and its window. */
export interface LocalRashifalQuery {
  date?: string;
  inputEra?: string;
  year?: number;
  month?: number;
  day?: number;
  jd?: number;
  /** No day named: today at the place. */
  today?: boolean;
  era?: string;
  language?: string;
  period: string;
}

/** A birth moment: a civil day in `era` and the clock on the birth zone's wall (12:00 when absent). */
export interface LocalBirth {
  era: string;
  year: number;
  month: number;
  day: number;
  clock?: string;
  tz: string;
}
export interface LocalPersonalRashifalQuery extends LocalRashifalQuery {
  birth: LocalBirth;
  birthLat: number;
  birthLon: number;
  /** When the dasha is read, as a Julian Day (UT); now when absent. */
  asOfJd?: number;
}
export interface LocalJanmaQuery {
  birth: LocalBirth;
  era?: string;
  language?: string;
}

/** A kundali route (`/kundali/vimshottari`, `/kundali/dasha/expand`, `/shadbala`, `/kundali/detail`): the moment, read at the request's place. */
export type LocalKundaliQuery =
  | { route: "vimshottari" | "shadbala" | "detail" | "report"; moment: import("../jyotish/kundali/engine").KundaliMoment; cycles?: number; ayanamsha?: string; era?: string; language?: string }
  | { route: "expand"; lord: string; start: string; end: string; system?: string; fullYears?: number }
  | { route: "day"; date: string; era: string }
  | { route: "milan"; boy: import("../jyotish/kundali/engine").MilanPerson; girl: import("../jyotish/kundali/engine").MilanPerson; lang?: string; ayanamsha?: string };

/** What a sait route answers: a month of every category, one category's year, its detail or its personal reading. */
export type LocalSaitPayload =
  | import("../api-types").SaitMonthAllResponse
  | import("../api-types").SaitResponse
  | import("../api-types").SaitDetailResponse
  | import("../api-types").SaitPersonalizeResponse;

/** What a kundali route answers, by route: expand, milan, vimshottari, shadbala, day, detail, report. */
export type LocalKundaliPayload =
  | import("../api-types").DashaExpandResponse
  | import("../api-types").KundaliMilanResponse
  | import("../api-types").VimshottariResponse
  | import("../api-types").ShadbalaResponse
  | import("../api-types").KundaliResponse
  | import("../api-types").KundaliDetailResponse
  | { records: import("../api-types").ReportRecord[] };

/** One of the gochar routes: a day (`date` or `jd`), the BS year summary (`year`), a timeline (`from`/`to`), a graha year (`graha` + `year`) or graha sthiti (`sthiti`). */
export interface LocalGocharQuery {
  date?: string;
  jd?: number;
  year?: number;
  graha?: "asta" | "vakri";
  from?: string;
  to?: string;
  level?: string;
  grahas?: string;
  sthiti?: string;
  upcoming?: boolean;
  /** Only when the request names an era is the answer rendered for it (the server's era layer). */
  era?: string;
  language?: string;
}

export type LocalElementQuery =
  | { route: "list" }
  | { route: "day"; name: string; date: string; era: string; language?: string }
  | { route: "month"; name: string; year: number; month: number }
  | { route: "spans"; name: string; era: string; year: number; month: number; language?: string };

export interface LocalCalendar {
  /** A BS month grid (lite), or null for the server. */
  month(q: LocalMonthQuery, location?: LocalPlaceQuery): Promise<LiteMonthPayload | FullMonthPayload | null>;
  /** The scored rashifal for a day's window (`/panchanga/rashifal`), or null for the server. */
  rashifal(q: LocalRashifalQuery, location?: LocalPlaceQuery): Promise<import("../api-types").RashifalBlock | null>;
  /** The rashifal read against one birth chart (`/panchanga/rashifal/personal`), or null for the server. */
  personalRashifal(q: LocalPersonalRashifalQuery, location?: LocalPlaceQuery): Promise<import("../api-types").RashifalPersonal | null>;
  /** The birth Moon's nakshatra and rashi (`/panchanga/rashifal/janma`), or null for the server. */
  janma(q: LocalJanmaQuery, location?: LocalPlaceQuery): Promise<import("../api-types").JanmaRashi | null>;
  /** The sait listings (`/nepal/sait/{year}/{category}` and `/month/{m}`), or null for the server. */
  sait(
    q: {
      year: number;
      category?: string;
      month?: number;
      /** The detail route: each day's window; the rules switched off and the bratabandha nakshatra mode. */
      detail?: { exclude?: string[]; nakshatraMode?: string };
      /** The personalize route: the days read against one birth chart. */
      personalize?: import("./sait-routes").SaitBirth;
      era?: string;
      language?: string;
    },
    location?: LocalPlaceQuery,
  ): Promise<LocalSaitPayload | null>;
  /** The gochar routes (transit table, ingress timelines, year summary, graha asta/vakri, graha sthiti), or null for the server. */
  gochar(q: LocalGocharQuery, location?: LocalPlaceQuery): Promise<import("../panchanga/engine/gochar").GocharRoutePayload | null>;
  /** The lite grid alone (what `month` builds on). */
  liteMonth(q: LocalMonthQuery, location?: LocalPlaceQuery): Promise<LiteMonthPayload | null>;
  festivals(q: LocalListingQuery, location?: LocalPlaceQuery): Promise<FestivalsResponse | null>;
  holidays(q: LocalListingQuery, location?: LocalPlaceQuery): Promise<HolidaysResponse | null>;
  upcoming(
    q: { days: number; limit: number; holidaysOnly: boolean },
    location?: LocalPlaceQuery,
  ): Promise<UpcomingFestivalsResponse | null>;
  /** A day's panchanga (`/panchanga/{date}`, Surya Siddhanta, a known city or the default place), or null for the server. */
  day(q: { date?: string; inputEra?: string; jd?: number; today?: boolean; era: string; language?: string; detail?: boolean; slim?: boolean; festivals?: boolean; midnight?: boolean; civil?: boolean }, location?: LocalPlaceQuery): Promise<PanchangaDay | null>;
  /** The panchanga at a clock on a civil day (`/panchanga/at-time?clock=` with `jd`, a typed date or today), or null for the server. */
  atTime(q: { jd?: number; date?: string; inputEra?: string; today?: boolean; clock: string; era?: string; language?: string; ayanamsha?: string }, location?: LocalPlaceQuery): Promise<PanchangaDay | null>;
  /** The sunrise / sunset / ayana grid of a BS year (`/panchanga/year/{year}/sun`), or null for the server. */
  yearSun(q: { year: number; era: string; language?: string }, location?: LocalPlaceQuery): Promise<ReturnType<typeof import("../panchanga/engine/year").yearSunTimes>>;
  /** The year wheel's payload (`/panchanga/year/{year}?wheel=true`, a BS year), or null for the server. */
  yearWheel(q: { year: number; era: string; month?: number }, location?: LocalPlaceQuery): Promise<ReturnType<typeof import("../panchanga/engine/year").yearWheel>>;
  /** An element route (`/panchanga/element/...`, `/panchanga/elements`, Surya Siddhanta), or null for the server. */
  element(q: LocalElementQuery, location?: LocalPlaceQuery): Promise<ElementsList | ElementDayResponse | ElementMonthResponse | ElementSpansResponse | null>;
  /** The printable patro month (`/nepal/patro/{y}/{m}`, the default format), or null for the server. */
  patro(q: { year: number; month: number }, location?: LocalPlaceQuery): Promise<import("../panchanga/engine/patro-month").PatroMonthPayload | null>;
  /** A graha year route (`/nepal/panchak/year/{year}`), or null for the server. */
  grahaYear(q: { kind: "panchak"; year: number; era: string; language?: string }, location?: LocalPlaceQuery): Promise<ReturnType<typeof import("../panchanga/engine/panchak").panchakYear>>;
  /** A kundali route made on the device, or null for the server. */
  /** The kundali route's payload: each route answers its own reply type, and the caller names the one it asked for. */
  kundali(q: LocalKundaliQuery, location?: LocalPlaceQuery): Promise<LocalKundaliPayload | null>;
  /** The BS year's adhik and kshaya months (`/nepal/special-months/{year}`), or null for the server. */
  specialMonths(q: { year: number }, location?: LocalPlaceQuery): Promise<import("../api-types").SpecialMonthsResponse | null>;
  /** The current ऋतु, the next season starts and the ayanas (`/seasons/tropical`), or null for the server. */
  seasons(location?: LocalPlaceQuery): Promise<import("../api-types").TropicalSeasonsResponse | null>;
  /** The eclipses of a year (Surya Siddhanta or Drik), or null for the server. */
  eclipse(q: { kind: "solar" | "lunar"; year: number; era: string; language?: string }, location?: LocalPlaceQuery): Promise<import("../api-types").EclipseYearResponse | null>;
}

/** The shared store a month may be read from and offered to (the server's `/v1/shared/month/{key}`). */
export interface SharedMonthStore {
  /** The stored month (JSON another device sent: checked with `looksLikeMonth` before use), "miss" when the server has none yet, "error" when it could not be asked. */
  get(key: string): Promise<Record<string, unknown> | "miss" | "error">;
  /** Offers a month other devices at the same place can reuse. Fire and forget. */
  put(key: string, body: string): void;
}

/**
 * Answers this device already worked out, kept between sessions (the app's cache folder or Cache
 * Storage). The app scopes it to its build, so an engine change never serves an old answer.
 */
export interface ResultStore {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

/**
 * Methods whose answer depends only on the request, the place and the calculation (not on the clock):
 * kept in the result store. A request for "today" is never kept.
 */
const KEPT_METHODS = new Set<PropertyKey>(["month", "liteMonth", "festivals", "holidays", "day", "yearSun", "yearWheel", "element", "patro", "grahaYear", "specialMonths", "eclipse", "sait"]);

export interface LocalCalendarOptions {
  /** Shared results: asked before working a month out, offered one after. Optional. */
  shared?: SharedMonthStore;
  /**
   * Read on every call: the device carries the ephemeris, so a month is worked out here first and the
   * shared store is asked only when that gives nothing (then checked for a miss in the background, to
   * offer the result). Without it the store is asked first.
   */
  localFirst?: () => boolean;
  /** This device's own answers from earlier sessions: asked first, written after working one out. Optional. */
  results?: ResultStore;
  /** The app's sky of one system, opened once. */
  loadSky: (system: SkySystem) => Promise<Sky>;
  /** The calculation the request is for, read on every call (the app's choice); null sends it to the server. */
  system: () => { system: SkySystem; ayanamsha: DrikAyanamsha } | null;
  /** Read on every call: false sends every request to the server (the kill switch). */
  enabled: () => boolean;
  /** For a breadcrumb; never rethrown. */
  onError?: (error: unknown) => void;
  /** Why a method gave the server the answer (which null it returned); for a report tag, never rethrown. */
  onMiss?: (method: string, reason: string) => void;
}

/** Cities a request names by id: the default and the popular list, and every city the app has been sent. */
const CITIES = new Map<number, FestivalPlace>([
  [1283240, { latitude: 27.70169, longitude: 85.3206, timeZone: "Asia/Kathmandu", cityId: 1283240, cityName: "Kathmandu" }], // Kathmandu (the default)
  [1282898, { latitude: 28.26689, longitude: 83.96851, timeZone: "Asia/Kathmandu", cityId: 1282898, cityName: "Pokhara" }],
  [1283613, { latitude: 27.68027, longitude: 84.43647, timeZone: "Asia/Kathmandu", cityId: 1283613, cityName: "Bharatpur" }],
  [1282931, { latitude: 27.67658, longitude: 85.31417, timeZone: "Asia/Kathmandu", cityId: 1282931, cityName: "Pātan" }],
  [1283582, { latitude: 26.45505, longitude: 87.27007, timeZone: "Asia/Kathmandu", cityId: 1283582, cityName: "Biratnagar" }],
  [1283562, { latitude: 27.70055, longitude: 83.44836, timeZone: "Asia/Kathmandu", cityId: 1283562, cityName: "Butwāl" }],
  [1283460, { latitude: 26.81436, longitude: 87.27972, timeZone: "Asia/Kathmandu", cityId: 1283460, cityName: "Dharān" }],
  [6941099, { latitude: 28.05, longitude: 81.61667, timeZone: "Asia/Kathmandu", cityId: 6941099, cityName: "Nepalgunj" }],
  [1283095, { latitude: 28.96399, longitude: 80.17715, timeZone: "Asia/Kathmandu", cityId: 1283095, cityName: "Bhimdatta" }],
  [1275339, { latitude: 19.07283, longitude: 72.88261, timeZone: "Asia/Kolkata", cityId: 1275339, cityName: "Mumbai" }],
  [1273294, { latitude: 28.65195, longitude: 77.23149, timeZone: "Asia/Kolkata", cityId: 1273294, cityName: "Delhi" }],
  [5128581, { latitude: 40.71427, longitude: -74.00597, timeZone: "America/New_York", cityId: 5128581, cityName: "New York City" }],
  [2147714, { latitude: -33.86785, longitude: 151.20732, timeZone: "Australia/Sydney", cityId: 2147714, cityName: "Sydney" }],
]);

/** Keeps a city's coordinates (from a city search, nearest or popular answer) so a later request naming its id is answered here. */
export function rememberCity(city: { id?: unknown; lat?: unknown; lon?: unknown; timezone?: unknown; name?: unknown }): void {
  const { id, lat, lon, timezone } = city;
  if (typeof id !== "number" || typeof lat !== "number" || typeof lon !== "number" || typeof timezone !== "string") return;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !timezone) return;
  if (CITIES.size > 2000) return;
  const name = (city as { name?: unknown }).name;
  CITIES.set(id, { latitude: lat, longitude: lon, timeZone: timezone, cityId: id, cityName: typeof name === "string" ? name : undefined });
}

/**
 * The place a request means, as the server resolves it: a city id first (its stored coordinates),
 * then coordinates with a zone. A city it does not know, or a bare name, goes to the server.
 */
function placeOf(location: LocalPlaceQuery | undefined, kathmandu: FestivalPlace): FestivalPlace | null {
  if (!location) return kathmandu;
  if (location.city_id != null) {
    const known = CITIES.get(Number(location.city_id));
    if (known) return known;
    // A city the device has not been sent this session: its coordinates (the apps store them with the id).
    if (typeof location.lat !== "number" || typeof location.lon !== "number") return null;
  } else if (location.city) return null;
  const { lat, lon } = location;
  if (typeof lat !== "number" || typeof lon !== "number") return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  // A link with coordinates but no zone: Nepal's box is Nepal time; elsewhere the server finds the zone.
  const inNepal = lat >= 26.3 && lat <= 30.5 && lon >= 80 && lon <= 88.3;
  const timezone = location.timezone || (inNepal ? "Asia/Kathmandu" : null);
  if (!timezone) return null;
  const cityId = location.city_id != null ? Number(location.city_id) : undefined;
  return { latitude: lat, longitude: lon, timeZone: timezone, ...(cityId !== undefined && Number.isFinite(cityId) ? { cityId } : {}) };
}

/**
 * A coordinate place's name, as the server's nearest-town lookup gives it: the nearest city the
 * device knows within 25 km, otherwise the coordinates themselves.
 */
export function coordinateName(place: { latitude: number; longitude: number }): string {
  const rad = Math.PI / 180;
  let best: { name: string; km: number } | null = null;
  for (const city of CITIES.values()) {
    if (!city.cityName) continue;
    const dLat = (city.latitude - place.latitude) * rad;
    const dLon = (city.longitude - place.longitude) * rad * Math.cos(place.latitude * rad);
    const km = 6371 * Math.hypot(dLat, dLon);
    if (km <= 25 && (!best || km < best.km)) best = { name: city.cityName, km };
  }
  return best?.name ?? `${place.latitude.toFixed(2)}°, ${place.longitude.toFixed(2)}°`;
}

const MONTHS = new Map<string, SharedMonth>();
const AD_MONTHS = new Map<string, SharedGregorianMonth>();
function remember<M>(months: Map<string, M>, key: string, month: M): void {
  months.delete(key);
  months.set(key, month);
  while (months.size > 36) months.delete(months.keys().next().value as string);
}

const cell = (negative: string, positive: string, value: number) =>
  `${value < 0 ? negative : positive}${Math.abs(Math.round(value * 100))}`;

/** Bump when a calculation fix changes month rows, so months stored by older versions are left alone. */
const MONTH_ENGINE = "m4";

/**
 * `{system}-{ayanamsha}.{bsYear}.{month}.{lat}.{lon}.{flags}.{zone}.{engine}`: letters, digits, `-`, `_` and
 * `.` only. The zone is in it: two places in one cell on either side of a border (Biratnagar, Jogbani)
 * keep different clocks, and the day a tithi belongs to can follow the clock.
 */
function monthKey(calc: { system: SkySystem; ayanamsha: DrikAyanamsha }, q: LocalMonthQuery, lat: number, lon: number, timeZone: string): string {
  const system = calc.system === "surya" ? "surya" : `drik-${calc.ayanamsha}`;
  const zone = timeZone.replace(/\+/g, "p").replace(/[^A-Za-z0-9_-]/g, "_");
  return [system, q.year, q.month, cell("s", "n", lat), cell("w", "e", lon), q.excludeInternational ? "x1" : "x0", zone, MONTH_ENGINE].join(".");
}

function looksLikeMonth(v: Record<string, unknown>, q: LocalMonthQuery): v is Record<string, unknown> & SharedMonth {
  return v.year_bs === q.year && v.month_bs === q.month && Array.isArray(v.calendar) && v.calendar.length === v.month_length;
}

export function makeLocalCalendar(options: LocalCalendarOptions): LocalCalendar {
  /**
   * The reader's sky and the Surya sky, opened together, after one macrotask. The work after it is
   * synchronous and can run for seconds; started from a promise chain it would run before React Native
   * puts the page's first frame on screen (views mount only once the current task and its microtasks
   * finish), so a page opened on the device stayed blank until the numbers were done. A zero-delay
   * yield is that one task; a fixed delay only added wait on every call.
   */
  const skiesFor = async (calc: { system: SkySystem; ayanamsha: DrikAyanamsha }): Promise<FestivalSkies> => {
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    const [surya, drik] = await Promise.all([options.loadSky("surya"), calc.system === "surya" ? null : options.loadSky("drik")]);
    return { surya, sky: drik ? drik.withAyanamsha(calc.ayanamsha) : surya };
  };
  const run = async <T extends object>(
    location: LocalPlaceQuery | undefined,
    make: (m: typeof import("./festival-payloads"), skies: FestivalSkies, place: FestivalPlace) => T | null | Promise<T | null>,
  ): Promise<T | null> => {
    if (!options.enabled()) return null;
    try {
      const m = await import("./festival-payloads");
      const place = placeOf(location, m.KATHMANDU_PLACE);
      if (!place) return null;
      const calc = options.system();
      if (calc === null) return null;
      return await make(m, await skiesFor(calc), place);
    } catch (error) {
      options.onError?.(error);
      return null;
    }
  };
  /**
   * The reader's sky (Surya, or Drik in the reader's ayanamsha), the Surya sky (the civil grid and the
   * solar festival rules always read it) and the place the device can answer for (the default, or a
   * known city), or null for the server.
   */
  const surya = async (location?: LocalPlaceQuery, ayanamsha?: string) => {
    if (!options.enabled()) return null;
    const chosen = options.system();
    if (chosen === null) return null;
    // As on the server, a named ayanamsha only picks the Drik reading: under the Surya Siddhanta it is
    // ignored (the text has its own), so the kundali page naming one never swaps in the Drik sky.
    const drik = chosen.system !== "surya";
    const named = ayanamsha && drik ? drikAyanamshaOf(ayanamsha) : null;
    if (ayanamsha && drik && !named) return null;
    const calc = named ? { system: "drik" as const, ayanamsha: named } : chosen;
    // A known city, or any coordinate pair with its time zone: the device computes it (the server is
    // only a lookup). Without a time zone placeOf gives null and the server answers.
    const m = await import("./festival-payloads");
    const found = placeOf(location, m.KATHMANDU_PLACE);
    if (!found) return null;
    const snap = (v: number) => (location ? Math.round(v * 100) / 100 : v);
    const { sky, surya: suryaSky } = await skiesFor(calc);
    return {
      sky,
      surya: suryaSky,
      place: { latitude: snap(found.latitude), longitude: snap(found.longitude), timeZone: found.timeZone, name: found.cityName ?? (location ? coordinateName(found) : "Kathmandu"), ...(found.cityId !== undefined ? { cityId: found.cityId } : {}) },
    };
  };

  /** The civil day (JDN) a request names: a Julian Day, today at the place, or a date in the era it is written in. */
  const namedJdn = async (
    q: { date?: string; inputEra?: string; jd?: number; today?: boolean; year?: number; month?: number; day?: number; era?: string },
    zone: string,
  ): Promise<number | null> => {
    const { jdnFromIso, bsToJdn } = await import("../astronomy/lunar-month");
    if (q.jd !== undefined) return Math.floor(q.jd + 0.5);
    if (q.today) {
      const { wallIn } = await import("../panchanga/engine/instant");
      return jdnFromIso(wallIn(Date.now() / 86_400_000 + 2_440_587.5, zone).iso.slice(0, 10));
    }
    const era = q.inputEra ?? q.era ?? "bs";
    if (q.year !== undefined && q.month !== undefined && q.day !== undefined) {
      const pad = (n: number) => String(n).padStart(2, "0");
      if (era === "ad") return jdnFromIso(`${String(q.year).padStart(4, "0")}-${pad(q.month)}-${pad(q.day)}`);
      return era === "bs" ? bsToJdn(q.year, q.month, q.day) : null;
    }
    if (q.date === undefined) return null;
    if (era === "ad") return jdnFromIso(q.date);
    if (era === "bs") {
      const [y, mo, d] = q.date.split("-").map(Number);
      return bsToJdn(y!, mo!, d!);
    }
    return null;
  };

  const FULL_MONTHS = new Map<string, FullMonthPayload>();

  const calendar: LocalCalendar = {
    month: async (q, location) => {
      const lite = await calendar.liteMonth(q, location);
      if (!lite || !q.full) return lite;
      try {
        const { lat, lon } = lite.location;
        const calc = options.system();
        if (!calc) return null;
        const key = `${monthKey(calc, q, lat ?? 0, lon ?? 0, lite.location.timezone ?? "")}.${q.slim ? "slim" : "full"}.${q.era}.${q.language ?? ""}.${lite.location.city_id ?? ""}`;
        const memo = FULL_MONTHS.get(key);
        if (memo) return memo;
        const { sky, surya: suryaSky } = await skiesFor(calc);
        const { fullMonth } = await import("../panchanga/engine/month-full");
        const made: FullMonthPayload | null = fullMonth(sky, suryaSky, lite, { slim: q.slim, era: q.era });
        if (!made) return null;
        FULL_MONTHS.delete(key);
        FULL_MONTHS.set(key, made);
        while (FULL_MONTHS.size > 4) FULL_MONTHS.delete(FULL_MONTHS.keys().next().value as string);
        return made;
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    liteMonth: async (q, location) => {
      if (q.era === "ad" || q.era === "bc") {
        // A Gregorian month is the same rows over the civil days of that month, each with its BS date.
        const calc = options.system();
        if (calc === null) return null;
        return run(location, async (_m, skies, place) => {
          const lat = Math.round(place.latitude * 100) / 100;
          const lon = Math.round(place.longitude * 100) / 100;
          const key = `${monthKey(calc, q, lat, lon, place.timeZone)}.${q.era}`;
          const echo = {
            lat,
            lon,
            timezone: place.timeZone,
            name: place.cityName ?? (place.cityId !== undefined ? "" : "Kathmandu"),
            ...(place.cityId !== undefined ? { city_id: place.cityId } : {}),
          };
          const memo = AD_MONTHS.get(key);
          const finish = (shared: SharedGregorianMonth): SkyGregorianMonthPayload => ({ ...shared, location: echo, language: q.language === "en" || q.language === "ne" ? q.language : "en" });
          if (memo) return finish(memo);
          const { skyGregorianMonth } = await import("../astronomy/sky-month");
          const made = skyGregorianMonth(skies, { year: q.year, month: q.month, era: q.era as "ad" | "bc", excludeInternational: q.excludeInternational, language: q.language, place: { latitude: lat, longitude: lon, timeZone: place.timeZone } });
          if (!made) return null;
          const { location: _l, language: _g, ...shareable } = made;
          remember(AD_MONTHS, key, shareable);
          return finish(shareable);
        });
      }
      if (q.era !== "bs") return null;
      const calc = options.system();
      if (calc === null) return null;
      return run(location, async (_m, skies, place) => {
        // Every device at the same place makes the same bytes: the place is snapped to 0.01 degree
        // (about a kilometre, two seconds of sunrise) and what differs between callers (the
        // location echo, the language) is left out of what is shared and put back after.
        const lat = Math.round(place.latitude * 100) / 100;
        const lon = Math.round(place.longitude * 100) / 100;
        const key = monthKey(calc, q, lat, lon, place.timeZone);
        const echo = {
          lat,
          lon,
          timezone: place.timeZone,
          name: place.cityName ?? (place.cityId !== undefined ? "" : "Kathmandu"),
          ...(place.cityId !== undefined ? { city_id: place.cityId } : {}),
        };
        const finish = (shared: SharedMonth): SkyMonthPayload => ({
          ...shared,
          location: echo,
          language: q.language === "en" || q.language === "ne" ? q.language : "ne",
        });
        const memo = MONTHS.get(key);
        if (memo) return finish(memo);
        const store = options.shared;
        const ask = () => (store ? store.get(key).catch(() => "error" as const) : Promise.resolve("error" as const));
        const stored = (hit: Awaited<ReturnType<typeof ask>>) => (hit !== "miss" && hit !== "error" && looksLikeMonth(hit, q) ? hit : null);
        const compute = async () => {
          const { skyMonth } = await import("../astronomy/sky-month");
          const made = skyMonth(skies, {
            bsYear: q.year,
            bsMonth: q.month,
            excludeInternational: q.excludeInternational,
            language: q.language,
            place: { latitude: lat, longitude: lon, timeZone: place.timeZone },
          });
          if (!made) return null;
          const { location: _l, language: _g, ...shareable } = made;
          return shareable;
        };
        const offer = (shareable: SharedMonth) => {
          try {
            store?.put(key, JSON.stringify(shareable));
          } catch {
            // Offering a result is best effort.
          }
        };
        // The grid never waits on the network when the device can work the month out itself.
        if (options.localFirst?.()) {
          const made = await compute().catch((error: unknown) => (options.onError?.(error), null));
          if (made) {
            remember(MONTHS, key, made);
            if (store) void ask().then((hit) => hit === "miss" && offer(made));
            return finish(made);
          }
          const hit = stored(await ask());
          if (!hit) return null;
          remember(MONTHS, key, hit);
          return finish(hit);
        }
        const hit = await ask();
        const found = stored(hit);
        if (found) {
          remember(MONTHS, key, found);
          return finish(found);
        }
        const made = await compute();
        if (!made) return null;
        remember(MONTHS, key, made);
        if (hit === "miss") offer(made);
        return finish(made);
      });
    },
    festivals: (q, location) => run(location, (m, skies, place) => m.festivalListingPayload(skies, place, q)),
    holidays: (q, location) => run(location, (m, skies, place) => m.holidayListingPayload(skies, place, q)),
    upcoming: (q, location) => run(location, (m, skies, place) => m.upcomingFestivalsPayload(skies, place, q)),
    day: async (q, location) => {
      try {
        const ctx = await surya(location);
        if (!ctx) return null;
        const { civilFromJdn } = await import("../astronomy/lunar-month");
        const jdn = await namedJdn(q, ctx.place.timeZone);
        if (jdn === null || jdn === undefined) return null;
        const day = civilFromJdn(jdn);
        const { dayResponse } = await import("../panchanga/engine/day-response");
        return dayResponse(
          ctx.sky,
          { year: day.year, month: day.month, day: day.day, ...ctx.place },
          { era: q.era, language: q.language, detail: q.detail, slim: q.slim, festivals: q.festivals ? { surya: ctx.surya } : undefined, midnight: q.midnight, civil: q.civil, surya: ctx.surya },
        );
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    specialMonths: async (q, location) => {
      try {
        const ctx = await surya(location);
        if (!ctx) return null;
        const { specialMonthsPayload } = await import("../panchanga/engine/special-months");
        return specialMonthsPayload(ctx.sky, ctx.place, q.year);
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    seasons: async (location) => {
      try {
        const ctx = await surya(location);
        if (!ctx) return null;
        const { tropicalSeasons } = await import("../panchanga/engine/seasons");
        return tropicalSeasons(ctx.sky, ctx.place, Date.now() / 86_400_000 + 2_440_587.5);
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    yearSun: async (q, location) => {
      // The year in the path is the BS year; another era's reading of it is the server's.
      if (q.era !== "bs") return null;
      try {
        const ctx = await surya(location);
        if (!ctx) return null;
        const { yearSunTimes } = await import("../panchanga/engine/year");
        return yearSunTimes(ctx.sky, q.year, ctx.place, { era: q.era, language: q.language });
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    yearWheel: async (q, location) => {
      if (q.era !== "bs" && q.era !== "ad") return null;
      try {
        const ctx = await surya(location);
        if (!ctx) return null;
        const { yearWheel } = await import("../panchanga/engine/year");
        // The request names an era only for BS (the app's `yearWheelRequestPath`); the response is rendered for it then.
        return yearWheel(ctx.sky, q.year, ctx.place, q.era === "bs" ? { era: "bs" } : undefined, q.month);
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    element: async (q, location) => {
      try {
        const ctx = await surya(location);
        if (!ctx) return null;
        const el = await import("../panchanga/engine/element");
        if (q.route === "list") return el.elementsList();
        if (q.route === "month") return el.elementMonth(ctx.sky, q.name, q.year, q.month, ctx.place);
        if (q.route === "spans") {
          const window = el.eraMonthWindow(q.era, q.year, q.month);
          return window ? el.elementSpans(ctx.sky, q.name, window[0], window[1], ctx.place, { era: q.era, language: q.language }) : null;
        }
        if (q.era !== "ad") return null;
        const { jdnFromIso, civilFromJdn } = await import("../astronomy/lunar-month");
        const jdn = jdnFromIso(q.date);
        if (jdn === null) return null;
        const day = civilFromJdn(jdn);
        return el.elementDay(ctx.sky, q.name, { year: day.year, month: day.month, day: day.day, ...ctx.place }, { era: q.era, language: q.language });
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    atTime: async (q, location) => {
      try {
        const ctx = await surya(location, q.ayanamsha);
        if (!ctx) return null;
        const { civilFromJdn } = await import("../astronomy/lunar-month");
        const jdn = await namedJdn(q, ctx.place.timeZone);
        if (jdn === null) return null;
        const day = civilFromJdn(jdn);
        const { atTimeResponse } = await import("../panchanga/engine/at-time");
        return atTimeResponse(ctx.sky, { year: day.year, month: day.month, day: day.day, ...ctx.place }, { clock: q.clock, era: q.era, language: q.language, surya: ctx.surya });
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    rashifal: async (q, location) => {
      try {
        const period = q.period as import("../jyotish/rashifal/engine").Period;
        if (!["daily", "weekly", "monthly", "yearly"].includes(period)) return null;
        const ctx = await surya(location);
        if (!ctx) return null;
        const jdn = await namedJdn(q, ctx.place.timeZone);
        if (jdn === null) return null;
        const { rashifalForDay } = await import("../jyotish/rashifal/engine");
        const payload = rashifalForDay(ctx.sky, jdn, ctx.place, period);
        if (!payload) return null;
        const { renderForEra, eraLanguage } = await import("../panchanga/engine/era-render");
        return q.era ? renderForEra(payload, q.era, q.language ?? eraLanguage(q.era)) : payload;
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    sait: async (q, location) => {
      try {
        const ctx = await surya(location);
        if (!ctx) return null;
        const r = await import("./sait-routes");
        const payload =
          q.month !== undefined
            ? r.saitMonthAll(ctx.sky, q.year, q.month, ctx.place)
            : !q.category
              ? null
              : q.personalize
                ? r.saitPersonalize(ctx.sky, q.year, q.category, ctx.place, q.personalize)
                : q.detail
                  ? r.saitDetail(ctx.sky, q.year, q.category, ctx.place, q.detail)
                  : r.saitMonthEntries(ctx.sky, q.year, q.category, ctx.place);
        if (!payload) return null;
        const { renderForEra, eraLanguage } = await import("../panchanga/engine/era-render");
        return q.era ? renderForEra(payload, q.era, q.language ?? eraLanguage(q.era)) : payload;
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    personalRashifal: async (q, location) => {
      const miss = (reason: string) => {
        options.onMiss?.("personalRashifal", reason);
        return null;
      };
      try {
        const period = q.period as import("../jyotish/rashifal/engine").Period;
        if (!["daily", "weekly", "monthly", "yearly"].includes(period)) return miss("period");
        const ctx = await surya(location);
        if (!ctx) return miss("place_or_system");
        const jdn = await namedJdn(q, ctx.place.timeZone);
        if (jdn === null) return miss("day");
        const e = await import("../jyotish/rashifal/engine");
        const moment = e.birthMoment(q.birth, { lat: q.birthLat, lon: q.birthLon });
        if (!moment) return miss("birth_moment");
        const natal = e.castNatal(ctx.sky, moment.utc, moment.wall, moment.zone, q.birthLat, q.birthLon);
        if (!natal) return miss("natal_lagna");
        const asOf = q.asOfJd ?? Date.now() / 86_400_000 + 2_440_587.5;
        const payload = e.personalRashifalForDay(ctx.sky, natal, jdn, ctx.place, period, asOf);
        if (!payload) return miss(`window_${period}`);
        const { renderForEra, eraLanguage } = await import("../panchanga/engine/era-render");
        return q.era ? renderForEra(payload, q.era, q.language ?? eraLanguage(q.era)) : payload;
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    janma: async (q, location) => {
      try {
        const ctx = await surya(location);
        if (!ctx) return null;
        const e = await import("../jyotish/rashifal/engine");
        const moment = e.birthMoment(q.birth);
        if (!moment) return null;
        const payload = e.janma(ctx.sky, moment.utc);
        if (!payload) return null;
        const { renderForEra, eraLanguage } = await import("../panchanga/engine/era-render");
        return q.era ? renderForEra(payload, q.era, q.language ?? eraLanguage(q.era)) : payload;
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    gochar: async (q, location) => {
      try {
        const ctx = await surya(location);
        if (!ctx) return null;
        const g = await import("../panchanga/engine/gochar");
        const { jdnFromIso, bsToJdn } = await import("../astronomy/lunar-month");
        const { renderForEra, eraLanguage } = await import("../panchanga/engine/era-render");
        const where = ctx.place;
        const render = <T extends object>(payload: T | null, era: string | undefined): T | null => (payload && era ? renderForEra(payload, era, q.language ?? eraLanguage(era)) : payload);
        const dateKey = (key: string, era: string): number | null => {
          if (era === "ad") return jdnFromIso(key);
          if (era !== "bs") return null;
          const [y, m, d] = key.split("-").map(Number);
          return bsToJdn(y!, m!, d!);
        };
        if (q.sthiti !== undefined) {
          const jdn = dateKey(q.sthiti, q.era ?? "ad");
          return jdn === null ? null : render(g.grahaSthiti(ctx.sky, jdn, where), q.era);
        }
        if (q.graha) {
          const { yearSpanJd, stampYear } = await import("../panchanga/engine/panchak");
          const era = q.era ?? "bs";
          const span = q.year === undefined ? null : yearSpanJd(era, q.year);
          if (!span || q.year === undefined) return null;
          if (q.graha === "vakri") return render(g.grahaVakriSpan(ctx.sky, span[0], span[1], where), q.era);
          return stampYear(g.grahaAstaSpan(ctx.sky, span[0], span[1], where), era, q.year, span, q.language);
        }
        if (q.year !== undefined) return render(g.gocharYear(ctx.sky, q.year, where), q.era);
        if (q.from !== undefined && q.to !== undefined) {
          const era = q.era ?? "ad";
          const a = dateKey(q.from, era);
          const b = dateKey(q.to, era);
          const level = (q.level ?? "pada") as import("../panchanga/engine/gochar").GocharLevel;
          if (a === null || b === null || b < a || !["pada", "nakshatra", "rashi", "patro", "udayast"].includes(level)) return null;
          const names = q.grahas ? q.grahas.split(",").map((n) => n.trim()).filter(Boolean) : undefined;
          if (names && names.some((n) => !g.GRAHA_ALL.includes(n as import("../panchanga/engine/gochar").GrahaKey))) return null;
          return render(g.gocharIngress(ctx.sky, a - 0.5, b - 0.5, where, level, names as import("../panchanga/engine/gochar").GrahaKey[] | undefined), q.era);
        }
        const jdn = q.jd !== undefined ? Math.floor(q.jd + 0.5) : q.date !== undefined ? dateKey(q.date, q.era ?? "bs") : null;
        return jdn === null ? null : render(g.gocharDay(ctx.sky, jdn, where, q.upcoming === true), q.era);
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    kundali: async (q, location) => {
      try {
        const k = await import("../jyotish/kundali/engine");
        if (q.route === "expand") return options.enabled() ? k.dashaExpand(q) : null;
        if (q.route === "day") {
          const ctx = await surya(location);
          return ctx ? k.kundaliDayRoute(ctx.sky, ctx.place, q.date, q.era, { era: q.era }) : null;
        }
        if (q.route === "milan") {
          const sky = await surya(undefined, q.ayanamsha);
          return sky ? k.milanRoute(sky.sky, q.boy, q.girl, q.lang) : null;
        }
        const ctx = await surya(location, q.ayanamsha);
        if (!ctx) return null;
        const jd = k.momentJd(q.moment, ctx.place.timeZone);
        if (jd === null) return null;
        const echo = { era: q.era, language: q.language };
        if (q.route === "vimshottari") return k.vimshottari(ctx.sky, jd, ctx.place, q.cycles ?? 1, echo);
        if (q.route === "shadbala") return k.shadbalaRoute(ctx.sky, jd, ctx.place, echo);
        if (q.route === "report") {
          const { kundaliReport } = await import("../jyotish/kundali/detail-engine");
          const records = kundaliReport(ctx.sky, jd, ctx.place, Date.now() / 86_400_000 + 2440587.5, q.language ?? "ne");
          return records && { records };
        }
        if (q.route === "detail") {
          const { kundaliDetail } = await import("../jyotish/kundali/detail-engine");
          const m = q.moment;
          const pad = (n: number) => String(n).padStart(2, "0");
          const date = m.year !== undefined && m.month !== undefined && m.day !== undefined ? `${m.year}-${pad(m.month)}-${pad(m.day)}` : undefined;
          return kundaliDetail(ctx.sky, jd, ctx.place, Date.now() / 86_400_000 + 2440587.5, { ...echo, date });
        }
        return null;
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    eclipse: async (q, location) => {
      const system = options.system()?.system;
      if (!options.enabled() || !system) return null;
      try {
        const m = await import("./festival-payloads");
        const place = placeOf(location, m.KATHMANDU_PLACE);
        if (!place) return null;
        return (await import("./eclipse-payload")).eclipseYearPayload(q, place, system);
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    grahaYear: async (q, location) => {
      try {
        const ctx = await surya(location);
        if (!ctx) return null;
        const { panchakYear } = await import("../panchanga/engine/panchak");
        return panchakYear(ctx.sky, q.era, q.year, ctx.place, q.language);
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
    patro: async (q, location) => {
      try {
        const ctx = await surya(location);
        if (!ctx) return null;
        // The patro page is the lite month grid under a header the month's middle day gives.
        const month = await calendar.month({ year: q.year, month: q.month, era: "bs" }, location);
        if (!month) return null;
        const pm = await import("../panchanga/engine/patro-month");
        const header = pm.calendarHeader(ctx.sky, q.year, q.month, ctx.place);
        return header ? pm.patroMonth(q.year, q.month, month, header) : null;
      } catch (error) {
        options.onError?.(error);
        return null;
      }
    },
  };
  // Drik outside the bundled years: the built-in series answers (3000 BCE to 3000 CE); only days past
  // it fetch the server's batch (or find it cached) first. Resolves to whether those days fall to the
  // approximate series, so a screen can say so.
  const withServerData = async (q: unknown): Promise<boolean> => {
    const calc = options.system();
    const named = typeof q === "object" && q !== null && typeof (q as { ayanamsha?: unknown }).ayanamsha === "string";
    if (!options.enabled() || (calc?.system !== "drik" && !named)) return false;
    try {
      const span = requestDays(q, await import("../astronomy/lunar-month"));
      if (!span) return false;
      const sky = await options.loadSky("drik");
      if (sky.needsServer(span[0] - 1, span[1] + 1)) {
        try {
          await sky.ensure(span[0] - 1, span[1] + 1);
        } catch (error) {
          options.onError?.(error);
        }
      }
      return sky.approximateIn(span[0], span[1]);
    } catch (error) {
      options.onError?.(error);
      return false;
    }
  };
  // Every method waits for that data first; one wrapper per method, so a method keeps its identity.
  const wrappers = new Map<PropertyKey, unknown>();
  return new Proxy(calendar, {
    get(target, key) {
      const method: unknown = Reflect.get(target, key);
      if (typeof method !== "function") return method;
      let wrapper = wrappers.get(key);
      if (!wrapper) {
        wrapper = async (...args: unknown[]) => {
          // 1. An answer this device already worked out for the same request, place and calculation.
          const store = options.enabled() ? options.results : undefined;
          const q = args[0] as { today?: unknown } | undefined;
          const storeKey = store && KEPT_METHODS.has(key) && !q?.today ? `${String(key)}|${JSON.stringify(options.system())}|${JSON.stringify(args)}` : null;
          if (store && storeKey) {
            const kept = await store.get(storeKey).catch(() => null);
            if (kept) {
              try {
                const { a, v } = JSON.parse(kept) as { a: boolean; v: unknown };
                skyNotice.set(a);
                return v;
              } catch {
                // A damaged entry is worked out again and overwritten.
              }
            }
          }
          // 2. Worked out here (shipped file, then the fallback; server data only past it).
          const approximate = await withServerData(args[0]);
          const answer: unknown = await Reflect.apply(method, target, args);
          const answered = answer !== null && answer !== undefined;
          // Only an answer the device gave can be approximate; a null goes to the server (3).
          skyNotice.set(approximate && answered);
          if (store && storeKey && answered) void store.put(storeKey, JSON.stringify({ a: approximate, v: answer })).catch(() => {});
          return answer;
        };
        wrappers.set(key, wrapper);
      }
      return wrapper;
    },
  });
}

type LunarMonthModule = Pick<typeof import("../astronomy/lunar-month"), "bsMonth" | "bsToJdn" | "civilJdn">;

/**
 * The civil days (first and last JDN) a local-calendar request reads, from its `jd`, `date`,
 * `datetime`, `from`/`to`, `year`/`month`/`day` or a nested `moment`/`birth`/`boy`/`girl`; null when
 * it names none (today). Only used to fetch stored data ahead, so a rough span is enough.
 */
export function requestDays(q: unknown, lunar: LunarMonthModule, defaultEra = "bs"): [number, number] | null {
  if (typeof q !== "object" || q === null) return null;
  const r = q as Record<string, unknown>;
  const era = typeof r.inputEra === "string" ? r.inputEra : typeof r.era === "string" ? r.era : defaultEra;
  const days: number[] = [];
  const add = (...ds: (number | null)[]) => {
    for (const d of ds) if (d !== null && Number.isFinite(d)) days.push(d);
  };
  const fromIso = (text: unknown, textEra: string) => {
    const m = typeof text === "string" ? /^(-?\d+)-(\d\d)-(\d\d)/.exec(text) : null;
    if (!m) return;
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    add(textEra === "bs" ? lunar.bsToJdn(y, mo, d) : lunar.civilJdn(y, mo, d));
  };
  if (typeof r.jd === "number") add(Math.floor(r.jd + 0.5));
  fromIso(r.date, era);
  fromIso(r.from, era);
  fromIso(r.to, era);
  fromIso(r.datetime, "ad");
  if (typeof r.year === "number") {
    const y = r.year;
    const month = typeof r.month === "number" ? r.month : null;
    const day = typeof r.day === "number" ? r.day : null;
    if (era === "bs") {
      const first = lunar.bsMonth(y, month ?? 1);
      const last = lunar.bsMonth(y, month ?? 12);
      if (first && last) add(day !== null ? first.first + day - 1 : first.first, day !== null ? first.first + day - 1 : last.first + last.length - 1);
    } else if (era === "ad" || era === "bc") {
      const year = era === "bc" ? 1 - y : y;
      add(lunar.civilJdn(year, month ?? 1, day ?? 1), lunar.civilJdn(year, month ?? 12, day ?? 31));
    }
  }
  for (const key of ["moment", "birth", "boy", "girl"]) {
    const inner = r[key];
    const nested = typeof inner === "object" && inner !== null && "moment" in inner ? (inner as { moment: unknown }).moment : inner;
    // A kundali moment without an era is AD, as the kundali engine reads it.
    const span = requestDays(nested, lunar, "ad");
    if (span) add(...span);
  }
  return days.length ? [Math.min(...days), Math.max(...days)] : null;
}

/** The app's calculation (`getCalculation()`) as a sky choice: Surya, or Drik in any ayanamsha the apps offer. */
export function skyChoiceOf(calculation: { system: string; ayanamsha: string }): { system: SkySystem; ayanamsha: DrikAyanamsha } | null {
  if (calculation.system === "surya_siddhanta") return { system: "surya", ayanamsha: "lahiri" };
  if (calculation.system !== "drik") return null;
  const ayanamsha = drikAyanamshaOf(calculation.ayanamsha);
  return ayanamsha ? { system: "drik", ayanamsha } : null;
}
