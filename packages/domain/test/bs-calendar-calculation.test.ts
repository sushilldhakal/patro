import { test } from "node:test";
import assert from "node:assert/strict";

import { adToBS, adToBsOrNull, bsToAD, BS_OFFLINE_TABLE_START_YEAR, BS_SUPPORTED_END_YEAR, BS_SUPPORTED_START_YEAR, formatDashaInstant, formatZonedBsMoment, getBSMonthLength } from "../src/calendar/bs-calendar";
import { DEFAULT_AYANAMSHA, DEFAULT_CALCULATION_SYSTEM, setAyanamsha, setCalculationSystem } from "../src/calendar/calculation-system";

const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);

test("every calculation shows the patro's month grid: drik's months are the Surya Siddhanta's", () => {
  const months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const grid = () => ({
    baisakh1: iso(bsToAD(2083, 1, 1)),
    shrawan1: iso(bsToAD(2083, 4, 1)),
    kartik1: iso(bsToAD(2083, 7, 1)),
    lengths: months.map((m) => getBSMonthLength(2083, m)),
  });
  try {
    setCalculationSystem("surya_siddhanta");
    const surya = grid();
    assert.deepEqual(surya, {
      baisakh1: "2026-04-14",
      shrawan1: "2026-07-17",
      kartik1: "2026-10-18",
      lengths: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    });
    // Drik with Lahiri used to open Shrawan, Kartik, Mangsir and Magh 2083 a day early.
    setCalculationSystem("drik");
    assert.deepEqual(grid(), surya);
    // Another ayanamsha changes drik's panchanga, never which day opens a month.
    setAyanamsha("raman");
    assert.deepEqual(grid(), surya);
    assert.deepEqual({ ...adToBS(utc("2026-04-14")), monthName: undefined }, { year: 2083, month: 1, day: 1, monthName: undefined });
  } finally {
    setCalculationSystem(DEFAULT_CALCULATION_SYSTEM);
    setAyanamsha(DEFAULT_AYANAMSHA);
  }
});

test("BS labels read years 0–99 as written and fall back to AD outside the table", () => {
  // AD 50: `new Date(50, …)` would read 1950 (BS 2006).
  const ad50 = new Date(Date.UTC(2000, 5, 15, 6));
  ad50.setUTCFullYear(50);
  const bs = adToBsOrNull(ad50);
  assert.ok(bs && bs.year >= 106 && bs.year <= 107, JSON.stringify(bs));
  assert.match(formatDashaInstant(ad50, "en", "UTC"), /, 10[67]$/);
  // Past BS 3000's last day there is no BS date: the label is AD, never "Chaitra 43800".
  const far = utc("2950-01-01");
  assert.equal(adToBsOrNull(far), null);
  assert.equal(formatDashaInstant(far, "en", "UTC"), "Jan 1, 2950");
  assert.match(formatZonedBsMoment(far, { lang: "en", timeZone: "UTC" }), /^January 1, 2950/);
  assert.deepEqual(adToBsOrNull(utc("2026-04-14")), adToBS(utc("2026-04-14")));
});

test("adToBS past the table's end or before its start stays a real date, a year on per year", () => {
  const end = BS_SUPPORTED_END_YEAR;
  const at = (iso: string) => adToBS(new Date(`${iso}T00:00:00Z`));
  for (const iso of ["3100-05-01", "4000-01-15", "9999-12-31"]) {
    const bs = at(iso);
    assert.ok(bs.year > end, `${iso}: ${bs.year}`);
    assert.ok(bs.month >= 1 && bs.month <= 12 && bs.day >= 1 && bs.day <= 32, `${iso}: ${JSON.stringify(bs)}`);
  }
  // A year on in AD is a year on in BS, give or take the year's edge.
  assert.ok(Math.abs(at("4001-06-01").year - at("4000-06-01").year - 1) === 0);
  const before = adToBS(new Date(Date.UTC(-200, 5, 1)));
  assert.ok(before.year < BS_SUPPORTED_START_YEAR && before.day >= 1 && before.day <= 32, JSON.stringify(before));
});

test("adToBS steps one BS day per AD day across both ends of the table and every block seam past them", () => {
  const DAY = 86_400_000;
  const step = (a: { year: number; month: number; day: number }, b: typeof a) =>
    (b.year === a.year && b.month === a.month && b.day === a.day + 1) ||
    (b.day === 1 && ((b.year === a.year && b.month === a.month + 1) || (b.year === a.year + 1 && b.month === 1 && a.month === 12)));
  const scan = (fromMs: number, days: number) => {
    let prev = adToBS(new Date(fromMs));
    for (let i = 1; i < days; i += 1) {
      const next = adToBS(new Date(fromMs + i * DAY));
      assert.ok(step(prev, next), `${new Date(fromMs + i * DAY).toISOString().slice(0, 10)}: ${prev.year}-${prev.month}-${prev.day} → ${next.year}-${next.month}-${next.day}`);
      prev = next;
    }
  };
  const end = bsToAD(BS_SUPPORTED_END_YEAR, 12, 1).getTime();
  scan(end - 400 * DAY, 800); // out of the table's end
  scan(end + 99 * 365 * DAY, 800); // the first block seam past it
  const start = bsToAD(BS_OFFLINE_TABLE_START_YEAR, 1, 1).getTime();
  scan(start - 400 * DAY, 800); // into the table's start
  scan(start - 101 * 365 * DAY, 800); // a block seam before it
});
