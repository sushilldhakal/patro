import { locationCacheKey, yearWheelRequestPath, type LocationParams, type YearWheelCalendar } from "@/lib/api";
import { getOfflineResponse } from "@/lib/offline/offline-http";
import { getOfflineDb, OFFLINE_STORE_SUPPORTED } from "@/lib/offline/offline-db";
import { calculationKey, getCalculation, withCalculation } from "@vedic-patro/domain/calendar/calculation-system";

export class OfflineUnavailableError extends Error {
  constructor(
    public readonly bsYear: number,
  ) {
    super(`No offline data cached for BS year ${bsYear} and no network connection.`);
    this.name = "OfflineUnavailableError";
  }
}

/**
 * The last few years read back, parsed. Offline, every month the user browses
 * slices its days out of the year payload; without this each month step read
 * and JSON-parsed the whole multi-megabyte year again on the JS thread.
 */
const PARSED_YEARS_KEPT = 2;
const parsedYears = new Map<string, Promise<YearWheelCalendar | null>>();

export function getCachedYear(year: number, location?: LocationParams): Promise<YearWheelCalendar | null> {
  if (!OFFLINE_STORE_SUPPORTED) return Promise.resolve(null);
  const key = `${year}:${locationCacheKey(location)}:${calculationKey()}`;
  let hit = parsedYears.get(key);
  if (hit) {
    // Most recently used goes last, so the oldest is evicted first.
    parsedYears.delete(key);
  } else {
    hit = readCachedYear(year, location);
    // A miss is not remembered: the year may be downloaded a moment later.
    hit.then((y) => {
      if (!y) parsedYears.delete(key);
    }, () => parsedYears.delete(key));
  }
  parsedYears.set(key, hit);
  while (parsedYears.size > PARSED_YEARS_KEPT) parsedYears.delete(parsedYears.keys().next().value!);
  return hit;
}

async function readCachedYear(year: number, location?: LocationParams): Promise<YearWheelCalendar | null> {
  // Current store: the raw response saved by an offline pack, keyed by the path the request went out
  // with, which names the calculation (lib/api.ts): a Surya Siddhanta or KP reader reads only their
  // own calculation's years, offline as online.
  const calculation = getCalculation();
  const saved = await getOfflineResponse(withCalculation(yearWheelRequestPath(year, location), calculation));
  if (saved) {
    try {
      return JSON.parse(saved) as YearWheelCalendar;
    } catch {
      /* unreadable copy: nothing offline for this year */
    }
  }
  // Older installs saved whole years in their own table, from the published calendar before any
  // calculation choice existed: no calculation now reads them.
  return null;
}

export interface DownloadedYearsSummary {
  years: number[];
  minYear: number | null;
  maxYear: number | null;
  count: number;
  approxBytes: number;
}

const EMPTY_SUMMARY: DownloadedYearsSummary = { years: [], minYear: null, maxYear: null, count: 0, approxBytes: 0 };

export async function listDownloadedYears(location?: LocationParams): Promise<DownloadedYearsSummary> {
  if (!OFFLINE_STORE_SUPPORTED) return EMPTY_SUMMARY;
  const db = await getOfflineDb();
  const rows = await db.getAllAsync<{ year: number; size: number }>(
    "SELECT year, LENGTH(payload) AS size FROM bs_year_cache WHERE location_key = ? ORDER BY year ASC",
    [locationCacheKey(location)],
  );
  const years = rows.map((r) => r.year);
  const approxBytes = rows.reduce((sum, r) => sum + (r.size ?? 0), 0);
  return {
    years,
    minYear: years.length ? years[0]! : null,
    maxYear: years.length ? years[years.length - 1]! : null,
    count: years.length,
    approxBytes,
  };
}

/** Bytes of the years an older build saved in its own table, every place. */
export async function legacyYearsBytes(): Promise<number> {
  if (!OFFLINE_STORE_SUPPORTED) return 0;
  const db = await getOfflineDb();
  const row = await db.getFirstAsync<{ bytes: number | null }>("SELECT SUM(LENGTH(payload)) AS bytes FROM bs_year_cache");
  return row?.bytes ?? 0;
}

/** Every year an older build saved in its own table, for every place (they predate computed months). */
export async function clearLegacyYears(): Promise<void> {
  if (!OFFLINE_STORE_SUPPORTED) return;
  const db = await getOfflineDb();
  await db.runAsync("DELETE FROM bs_year_cache");
  parsedYears.clear();
}

export async function clearDownloadedYears(location?: LocationParams): Promise<void> {
  if (!OFFLINE_STORE_SUPPORTED) return;
  const db = await getOfflineDb();
  await db.runAsync("DELETE FROM bs_year_cache WHERE location_key = ?", [locationCacheKey(location)]);
  parsedYears.clear();
}
