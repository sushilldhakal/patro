// Drik eclipses on the device against the published ones (NASA eclipse catalogue, maxima in UT).
import { test } from "node:test";
import assert from "node:assert/strict";
import { drikEclipseSpan } from "../src/astronomy/drik-eclipse";

const ktm = { latitude: 27.7172, longitude: 85.324, timeZone: "Asia/Kathmandu" };
const minutes = (iso: string) => Date.parse(iso) / 60_000;

test("2025-2026 eclipses: kind, type and maximum within two minutes; visibility from Kathmandu", () => {
  const solar = drikEclipseSpan(2460676.5, 2461406.5, "solar", ktm)!.events;
  const lunar = drikEclipseSpan(2460676.5, 2461406.5, "lunar", ktm)!.events;
  const want = [
    [solar, "2025-03-29T10:47:25Z", "partial", false],
    [solar, "2025-09-21T19:43:04Z", "partial", false],
    [solar, "2026-02-17T12:13:06Z", "annular", false],
    [solar, "2026-08-12T17:47:06Z", "total", false],
    [lunar, "2025-03-14T06:58:43Z", "total", false],
    [lunar, "2025-09-07T18:11:48Z", "total", true],
    [lunar, "2026-03-03T11:33:27Z", "total", true],
    [lunar, "2026-08-28T04:13:51Z", "partial", false],
  ] as const;
  assert.equal(solar.length + lunar.length, want.length);
  for (const [list, max, type, visible] of want) {
    const got = list.find((e) => Math.abs(minutes(e.max_utc) - minutes(max)) < 2);
    assert.ok(got, `eclipse at ${max}`);
    assert.equal(got.type, type, max);
    assert.equal(got.visible, visible, max);
    if (!visible && got.kind === "solar") assert.equal(got.begin_local, null, "no contacts through the Earth");
  }
  // 2025-09-07, Kathmandu: the umbra enters at 22:12 local (NASA U1 16:27 UT).
  const sept = lunar.find((e) => e.max_utc.startsWith("2025-09-07"))!;
  assert.ok(Math.abs(minutes(sept.begin_local!) - minutes("2025-09-07T22:12:00+05:45")) < 3);
});

test("null outside the series and before 1582", () => {
  assert.equal(drikEclipseSpan(2_200_000, 2_200_365, "solar", ktm), null);
  assert.equal(drikEclipseSpan(2_900_000, 2_900_365, "lunar", ktm), null);
});
