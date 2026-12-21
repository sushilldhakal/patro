import assert from "node:assert/strict";
import test from "node:test";
import { todayAdStringInTimezone, validTimeZone, zoneOffsetMsAt } from "../src/calendar/zoned-time";
import { zonedToIso } from "../src/calendar/event-time";

test("validTimeZone keeps a real IANA zone", () => {
  assert.equal(validTimeZone("Asia/Kathmandu"), "Asia/Kathmandu");
});

test("validTimeZone replaces names Intl doesn't know instead of throwing", () => {
  const device = Intl.DateTimeFormat().resolvedOptions().timeZone;
  assert.equal(validTimeZone("India Standard Time"), device);
  assert.equal(validTimeZone(""), device);
  assert.equal(validTimeZone(null), device);
});

test("zone helpers don't throw on a Windows zone name from a synced calendar", () => {
  assert.doesNotThrow(() => todayAdStringInTimezone(new Date(), "Nepal Standard Time"));
  assert.doesNotThrow(() => zonedToIso("2026-11-20", "10:15", "Nepal Standard Time"));
});

test("zoneOffsetMsAt gives the zone's UT offset, across the date line too", () => {
  const at = new Date("2026-12-19T20:00:00Z");
  assert.equal(zoneOffsetMsAt(at, "Asia/Kathmandu"), (5 * 60 + 45) * 60000);
  assert.equal(zoneOffsetMsAt(at, "America/New_York"), -5 * 3_600_000);
  assert.equal(zoneOffsetMsAt(at, "Pacific/Kiritimati"), 14 * 3_600_000);
});
