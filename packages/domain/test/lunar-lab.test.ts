// /learn/lunar-month. References: new moon 2026-01-18 19:52 UT and full moon 2026-02-01 22:09 UT
// (USNO); mean synodic 29.53 d, sidereal 27.32 d; the adhik Jyeshtha of 2026 (BS 2083).
import { test } from "node:test";
import assert from "node:assert/strict";
import { DAY, elongation, lunations, namedMonths, nextKeyTithis, nextNewMoon, prevNewMoon, siderealReturn, sunTravel, synodicReturn, tithiAt, tithisOfMonth } from "../src/learn/lunar-lab";

const at = (iso: string) => Date.parse(iso);
const near = (a: number, b: number, tol: number, what: string) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);

test("new and full moons of January 2026 to within minutes", () => {
  const nm = nextNewMoon(at("2026-01-10T00:00Z"));
  near(nm, at("2026-01-18T19:52Z"), 10 * 60000, "new moon");
  near(lunations(at("2026-01-10T00:00Z"), 1)[0]!.fullMs, at("2026-02-01T22:09Z"), 10 * 60000, "full moon");
  near(prevNewMoon(nm + DAY), nm, 2000, "prevNewMoon");
});

test("months vary around 29.53 days; sidereal ~27.32; the Sun moves ~27–31° meanwhile", () => {
  const ls = lunations(at("2026-01-01Z"), 13).map((l) => (l.endMs - l.newMs) / DAY);
  for (const d of ls) assert.ok(d > 29.2 && d < 29.9, `month ${d}`);
  near(ls.reduce((a, b) => a + b) / ls.length, 29.53, 0.05, "mean month");
  const t = at("2026-03-01Z");
  near((siderealReturn(t) - t) / DAY, 27.32, 0.4, "sidereal month");
  const moved = sunTravel(t, synodicReturn(t));
  assert.ok(moved > 26 && moved < 31, `sun moved ${moved}`);
});

test("thirty tithis fill the month, each 19–27 hours", () => {
  const ts = tithisOfMonth(nextNewMoon(at("2026-05-01Z")));
  assert.equal(ts.length, 30);
  for (const x of ts) {
    const h = (x.endMs - x.startMs) / 3600000;
    assert.ok(h > 19 && h < 27, `tithi ${x.index} ${h}h`);
  }
  const mid = (ts[7]!.startMs + ts[7]!.endMs) / 2;
  const now = tithiAt(mid);
  assert.equal(now.index, 7);
  near(now.startMs, ts[7]!.startMs, 5000, "tithi start");
  assert.ok(elongation(mid) > 84 && elongation(mid) < 96);
});

test("2026 has an adhik Jyeshtha; names follow the Sun, the nakshatra rule mostly agrees", () => {
  const ms = namedMonths(at("2026-01-01Z"), 13);
  const adhik = ms.filter((m) => m.adhik);
  assert.equal(adhik.length, 1);
  assert.equal(adhik[0]!.month, 1);
  assert.equal(new Date(adhik[0]!.newMs).toISOString().slice(0, 7), "2026-05");
  assert.ok(ms.filter((m) => m.nakshatraMonth === m.month).length >= 6);
  assert.equal(nextKeyTithis(at("2026-01-01Z")).length, 5);
});

test("panchanga limbs: each now sits inside its own solved span; karana names", async () => {
  const { panchangaAt, karanaNameIndex } = await import("../src/learn/lunar-lab");
  const t = at("2026-12-10T06:00Z");
  const p = panchangaAt(t);
  for (const l of [p.tithi, p.nakshatra, p.yoga, p.karana]) assert.ok(l.startMs <= t && t < l.endMs, JSON.stringify(l));
  assert.ok((p.nakshatra.endMs - p.nakshatra.startMs) / DAY > 0.8 && (p.nakshatra.endMs - p.nakshatra.startMs) / DAY < 1.4);
  assert.deepEqual([0, 1, 7, 8, 56, 57, 58, 59].map(karanaNameIndex), [10, 0, 6, 0, 6, 7, 8, 9]);
});
