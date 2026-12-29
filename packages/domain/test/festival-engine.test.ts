// The client festival engine against the server's festival lists (the Rust golden file, Surya
// Siddhanta, Kathmandu and New York) and against the dates the owner stated for the adhik and
// kshaya months of BS 2039 and BS 2085. It reads only the bundled sky files.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { Sky, type SkyIo } from "../src/astronomy/sky";
import { isoFromJdn, type PatroObserver } from "../src/astronomy/lunar-month";
import {
  computeFestivalDates,
  festivalObserver,
  festivalsForDay,
  generateBsFestivals,
  generateFestivals,
  rule,
  type FestivalContext,
} from "../src/festivals/festival-engine";

const root = new URL("../../../", import.meta.url);
const file = (name: string) => new Uint8Array(readFileSync(new URL(`packages/domain/sky-data/${name}.bin`, root)));
const io: SkyIo = {
  bundled: async (name) => file(name),
  readCache: async () => null,
  writeCache: async () => {},
  fetchBytes: async () => {
    throw new Error("the bundled years need no server");
  },
};

interface Loc {
  lat: number;
  lon: number;
  timezone: string;
  name: string;
}
type Row = Record<string, unknown>;
const golden = JSON.parse(
  readFileSync(new URL("apps/rust/crates/festivals/tests/fixtures/festival_golden.json", root), "utf8"),
) as {
  bs_years: { bs_year: number; location: Loc; festivals: Row[] }[];
  gregorian_years: { year: number; location: Loc; festivals: Row[] }[];
  days: { date: string; festivals: Row[] }[];
};

let surya: Sky | null = null;
async function ctxAt(loc: Loc): Promise<FestivalContext> {
  if (!surya) {
    surya = new Sky("surya", io);
    await surya.open();
  }
  const observer: PatroObserver = { sky: surya, latitude: loc.lat, longitude: loc.lon, timeZone: loc.timezone };
  return { observer, surya };
}
const KATHMANDU: Loc = { lat: 27.7172, lon: 85.324, timezone: "Asia/Kathmandu", name: "Kathmandu" };

/** Python drops the lunar festivals of a masa a kshaya lunation swallows; the owner's rule moves them (checked below). */
const LOST_MASA: Record<number, string> = { 2039: "Magh", 2085: "Poush" };
const withoutLost = (bsYear: number, list: Row[]) =>
  list.filter((f) => {
    const r = rule(String(f.id));
    return !(LOST_MASA[bsYear] && r.type === "lunar" && r.lunar_month === LOST_MASA[bsYear]);
  });

/**
 * Python asked each rule for one day a Gregorian year, so a lunar festival that came twice in a year
 * (January and, 354 days on, December) lost the second from both lists. The engine adds it; compared
 * to Python those rows are left out, and the test below checks them.
 */
function withoutRecovered(ctx: FestivalContext, list: Row[]): Row[] {
  const local = { ...ctx, observer: festivalObserver(ctx.observer) };
  return list.filter((f) => {
    const r = rule(String(f.id));
    if ((r.type ?? "lunar") !== "lunar") return true;
    const year = Number(String(f.start_date).slice(0, 4));
    const dates = computeFestivalDates(local, r, String(f.id), year);
    return dates !== null && isoFromJdn(dates[0]) === f.start_date;
  });
}

function compare(what: string, got: Row[], want: Row[]) {
  const n = Math.min(got.length, want.length);
  for (let i = 0; i < n; i += 1) {
    assert.equal(JSON.stringify(got[i]), JSON.stringify(want[i]), `${what} row ${i}`);
  }
  assert.equal(got.length, want.length, `${what}: count; got ${got.map((f) => f.id).join(",")}`);
}

for (const c of golden.bs_years) {
  test(`BS ${c.bs_year} ${c.location.name}: the year's festivals match the server`, async () => {
    const ctx = await ctxAt(c.location);
    const got = withoutRecovered(ctx, generateBsFestivals(ctx, c.bs_year) as unknown as Row[]);
    compare(`BS ${c.bs_year}`, firstOccurrences(withoutLost(c.bs_year, got)), withoutLost(c.bs_year, c.festivals));
  });
}

/** Python (the golden) dropped a festival's second occurrence in one BS year; compared to it, repeats are left out. */
function firstOccurrences(list: Row[]): Row[] {
  const seen = new Set<unknown>();
  return list.filter((f) => !seen.has(f.id) && seen.add(f.id));
}

test("a festival that comes round twice in one BS year is listed twice", async () => {
  const all = generateBsFestivals(await ctxAt(KATHMANDU), 2084);
  const starts = (id: string) => all.filter((f) => f.id === id).map((f) => f.start_date);
  assert.deepEqual(starts("ram-navami"), ["2027-04-15", "2028-04-04"]);
  assert.deepEqual(starts("navaratri-chaitra"), ["2027-04-07", "2028-03-27"]);
});

for (const c of golden.gregorian_years) {
  test(`AD ${c.year} ${c.location.name}: the year's festivals match the server`, async () => {
    const ctx = await ctxAt(c.location);
    const local = { ...ctx, observer: festivalObserver(ctx.observer) };
    compare(`AD ${c.year}`, withoutRecovered(ctx, generateFestivals(local, c.year) as unknown as Row[]), c.festivals);
  });
}

test("a lunar festival is kept every lunar year, December's too", async () => {
  const ctx = await ctxAt(KATHMANDU);
  const local = { ...ctx, observer: festivalObserver(ctx.observer) };
  const starts = (y: number) => generateFestivals(local, y).filter((f) => f.id === "saphala-ekadashi").map((f) => f.start_date);
  assert.equal(starts(2000).length, 2, String(starts(2000)));
  const all = [...new Set(Array.from({ length: 31 }, (_, i) => starts(2000 + i)).flat())].sort();
  // A lunar year is 354 or 384 days; a month lost to kshaya (BS 2085's Poush) moves it one on.
  for (let i = 1; i < all.length; i += 1) assert.ok(Date.parse(all[i]!) - Date.parse(all[i - 1]!) < 420 * 864e5, `${all[i - 1]} → ${all[i]}`);
});

test("a year of days in BS 2083: each day's festivals match the server", async () => {
  const all = generateBsFestivals(await ctxAt(KATHMANDU), 2083);
  for (const c of golden.days) compare(c.date, festivalsForDay(all, c.date) as unknown as Row[], c.festivals);
});

async function start(id: string, year: number): Promise<string | null> {
  const dates = computeFestivalDates(await ctxAt(KATHMANDU), rule(id), id, year);
  return dates ? isoFromJdn(dates[0]) : null;
}

test("BS 2039: lost Magha's festivals follow into Adhik Phalguna", async () => {
  assert.equal(await start("swasthani-brata-arambha", 1983), "1983-01-28");
  assert.equal(await start("saraswati-puja", 1983), "1983-02-18");
  assert.equal(await start("swasthani-brata-samapti", 1983), "1983-02-26");
  assert.equal(await start("magh-purnima", 1983), "1983-02-27");
  assert.ok(await start("saraswati-puja", 1982));
  assert.ok(await start("saraswati-puja", 1984));
});

test("BS 2085: lost Poush skips the Swasthani opening", async () => {
  assert.equal(await start("swasthani-brata-arambha", 2029), null);
  assert.ok(await start("swasthani-brata-arambha", 2028));
  assert.ok(await start("magh-purnima", 2029));
  assert.ok(await start("swasthani-brata-samapti", 2029));
});

test("the adhik months own Padmini and Parama", async () => {
  assert.equal(await start("padmini-ekadashi", 2028), "2028-10-28");
  assert.equal(await start("parama-ekadashi", 2028), "2028-11-12");
  assert.equal(await start("padmini-ekadashi", 2027), null);
});

