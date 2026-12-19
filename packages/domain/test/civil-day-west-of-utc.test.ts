import { test } from "node:test";
import assert from "node:assert/strict";

// Node applies a TZ change at once; each test file runs in its own process.
process.env.TZ = "America/Los_Angeles";

const { bsFromCivilIso, bsToAD, bsToCivilIso } = await import("../src/calendar/bs-calendar.ts");
const { addCivilDays, civilIsoFromDate, parseCivilIsoToDate } = await import("../src/calendar/patro-day.ts");

test("a BS date maps to the same AD day west of UTC", () => {
  assert.equal(new Date(Date.UTC(2026, 0, 1)).getDate(), 31, "TZ took effect");
  for (const iso of ["2026-12-19", "2026-04-14", "2027-01-01"]) {
    const bs = bsFromCivilIso(iso);
    assert.equal(bsToCivilIso(bs.year, bs.month, bs.day), iso);
    assert.equal(civilIsoFromDate(bsToAD(bs.year, bs.month, bs.day)), iso);
  }
});

test("stepping a civil day stays on whole days across a DST change", () => {
  // 2026-03-08 is the US spring-forward day.
  assert.equal(civilIsoFromDate(addCivilDays(new Date(Date.UTC(2026, 2, 7)), 1)), "2026-03-08");
  assert.equal(civilIsoFromDate(addCivilDays(new Date(Date.UTC(2026, 2, 8)), 1)), "2026-03-09");
});

test("UTC-noon day markers read as their own day at UTC+14", () => {
  process.env.TZ = "Pacific/Kiritimati";
  try {
    assert.equal(civilIsoFromDate(parseCivilIsoToDate("2026-12-19")), "2026-12-19");
  } finally {
    process.env.TZ = "America/Los_Angeles";
  }
});
