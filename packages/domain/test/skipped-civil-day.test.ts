import { test } from "node:test";
import assert from "node:assert/strict";

import { civilDayExists, civilJdn } from "../src/astronomy/lunar-month";

test("a day the clock skipped does not exist; its neighbours and DST days do", () => {
  assert.equal(civilDayExists(civilJdn(2011, 12, 30), "Pacific/Apia"), false);
  assert.equal(civilDayExists(civilJdn(2011, 12, 29), "Pacific/Apia"), true);
  assert.equal(civilDayExists(civilJdn(2011, 12, 31), "Pacific/Apia"), true);
  assert.equal(civilDayExists(civilJdn(1994, 12, 31), "Pacific/Kiritimati"), false);
  assert.equal(civilDayExists(civilJdn(2026, 3, 8), "America/New_York"), true);
  assert.equal(civilDayExists(civilJdn(2026, 11, 1), "America/New_York"), true);
  assert.equal(civilDayExists(civilJdn(2026, 12, 19), "Asia/Kathmandu"), true);
});

test("a wall time the clock skipped or showed twice takes the offset from before the change, as the server does", async () => {
  const { wallClockJd } = await import("../src/astronomy/lunar-month");
  const at = (y: number, mo: number, d: number, h: number, mi: number, zone: string) =>
    new Date(Math.round((wallClockJd(civilJdn(y, mo, d) - 0.5 + (h * 60 + mi) / 1440, zone) - 2440587.5) * 86_400_000)).toISOString();
  assert.equal(at(2026, 3, 8, 2, 30, "America/New_York"), "2026-03-08T07:30:00.000Z"); // gap: 03:30 EDT
  assert.equal(at(2026, 11, 1, 1, 30, "America/New_York"), "2026-11-01T05:30:00.000Z"); // fold: the first 01:30 (EDT)
  assert.equal(at(2026, 10, 25, 2, 30, "Europe/Berlin"), "2026-10-25T00:30:00.000Z"); // fold east of UT: CEST
  assert.equal(at(2026, 9, 6, 0, 0, "America/Santiago"), "2026-09-06T04:00:00.000Z"); // midnight gap: day starts 01:00
  assert.equal(at(2026, 12, 19, 0, 0, "Asia/Kathmandu"), "2026-12-18T18:15:00.000Z");
});
