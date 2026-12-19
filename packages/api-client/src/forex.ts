/**
 * Nepal Rastra Bank's published exchange rates, read straight from NRB's open API
 * (https://www.nrb.org.np/api-docs-v1/): no key, CORS open, so neither app routes it through our server.
 */
import { fetchWithDeadline } from "./http";

export const NRB_FOREX_URL = "https://www.nrb.org.np/api/forex/v1/rates";

export interface ForexRate {
  iso3: string;
  /** NRB's English name. */
  name: string;
  /** The rates are per this many units (100 INR, 10 JPY, 1 USD). */
  unit: number;
  buy: number;
  sell: number;
}

export interface ForexDay {
  /** The day NRB published these rates for (YYYY-MM-DD). */
  date: string;
  rates: ForexRate[];
}

interface NrbResponse {
  pagination?: { page: number; pages: number };
  data?: {
    payload?: {
      date: string;
      rates: { currency: { iso3: string; name: string; unit: number }; buy: string; sell: string }[];
    }[];
  };
}

/** Kathmandu's calendar date `daysAgo` days back (+05:45, no DST), without Intl. */
function kathmanduDate(daysAgo: number, now = Date.now()): string {
  return new Date(now + (5 * 60 + 45) * 60_000 - daysAgo * 86_400_000).toISOString().slice(0, 10);
}

/** Every day NRB published between `daysBack` days ago and today (Kathmandu), oldest first. */
async function fetchForexDays(daysBack: number, now: number): Promise<ForexDay[]> {
  // NRB pages 100 days at a time; a year is four pages.
  const days: NonNullable<NonNullable<NrbResponse["data"]>["payload"]> = [];
  for (let page = 1, pages = 1; page <= pages && page <= 10; page++) {
    const url = `${NRB_FOREX_URL}?page=${page}&per_page=100&from=${kathmanduDate(daysBack, now)}&to=${kathmanduDate(0, now)}`;
    const body = await fetchWithDeadline(url, 15_000, async (res) => {
      if (!res.ok) throw new Error(`NRB forex answered ${res.status}`);
      return (await res.json()) as NrbResponse;
    });
    days.push(...(body.data?.payload ?? []));
    pages = body.pagination?.pages ?? 1;
  }
  return days
    .map((d) => ({
      date: d.date,
      rates: d.rates
        .map((r) => ({ iso3: r.currency.iso3, name: r.currency.name, unit: r.currency.unit, buy: Number(r.buy), sell: Number(r.sell) }))
        .filter((r) => Number.isFinite(r.buy) && Number.isFinite(r.sell)),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** The latest NRB rates up to today (Kathmandu), looking back a week for weekends and holidays. */
export async function fetchForexRates(now = Date.now()): Promise<ForexDay | null> {
  return (await fetchForexDays(7, now)).at(-1) ?? null;
}

/** NRB's last 30 days (one page: 31 days at most), newest first. */
export async function fetchForexHistory(now = Date.now()): Promise<ForexDay[]> {
  return (await fetchForexDays(30, now)).reverse();
}

/** NRB's last year (four pages), newest first: the currency page's zoomable chart. */
export async function fetchForexYear(now = Date.now()): Promise<ForexDay[]> {
  return (await fetchForexDays(366, now)).reverse();
}

export const forexKeys = {
  latest: () => ["forex", "nrb", "latest"] as const,
  history: () => ["forex", "nrb", "history"] as const,
  year: () => ["forex", "nrb", "year"] as const,
};
