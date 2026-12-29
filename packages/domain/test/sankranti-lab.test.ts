// /learn/sankranti. Independent references, not the implementation's own numbers:
// - USNO equinox/solstice instants (UTC, to the minute) for 2025 and 2026;
// - Drik Panchang "Sankranti Moment" (Lahiri, IST): Mesha 2025 03:30 14 Apr,
//   Karka 2025 17:40 16 Jul, Makara 2027 21:14 14 Jan;
// - the printed Nepali patro: Mesha sankranti 2083 (2026) at 12:04 NPT, Baisakh 1 = 14 Apr 2026,
//   Magh 1 2082 = 15 Jan 2026;
// - plain geometry (12 × 30°) and the sidereal year (365.2564 d).
// The solar model is good to about 0.01° (~15 min of ingress time), so the
// event checks allow 20 minutes; root-search checks are much tighter.
import { test } from "node:test";
import assert from "node:assert/strict";

import { sunLongitude, wrap360 } from "../src/learn/celestial-sphere";
import { ayanamshaAt } from "../src/learn/ayanamsha-lab";
import {
  DAY,
  SANKRANTI_BOUNDARIES,
  ayanamshaOfSystem,
  dayTimeline,
  monthOpening,
  nepalTzMin,
  nextSankrantiMs,
  officialMonthStart,
  pairGap,
  sankrantiYear,
  seasonPoints,
  siderealSun,
  splitDuration,
  sunState,
} from "../src/learn/sankranti-lab";
import { rashiIndex } from "../src/learn/rashi-zodiac";

const MIN = 60000;
const near = (a: number, b: number, tol: number, msg = "") => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} vs ${b} (Δ ${a - b})`);
const signed = (d: number) => wrap360(d + 180) - 180;
const ist = (y: number, mo: number, d: number, h: number, m: number) => Date.UTC(y, mo - 1, d, h, m) - 330 * MIN;
const npt = (y: number, mo: number, d: number, h: number, m: number) => Date.UTC(y, mo - 1, d, h, m) - 345 * MIN;
const utcDay = (d: Date | null) => d?.toISOString().slice(0, 10);

test("twelve boundaries at 0°, 30° … 330°, each opening its own rashi", () => {
  assert.deepEqual(SANKRANTI_BOUNDARIES, [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]);
  SANKRANTI_BOUNDARIES.forEach((b, k) => assert.equal(rashiIndex(b), k));
  const s = 1 / 3600;
  assert.equal(rashiIndex(360 - s), 11, "359°59′59″ is still Mina");
  assert.equal(rashiIndex(0), 0, "exactly 0° is Mesha");
  assert.equal(rashiIndex(360), 0);
  assert.equal(rashiIndex(-s), 11, "just below 0° wraps to Mina");
});

test("sidereal = tropical − ayanamsha once, normalised to [0°, 360°)", () => {
  for (const ms of [Date.UTC(1900, 0, 1), Date.UTC(2025, 3, 13), Date.UTC(2026, 11, 9, 7), Date.UTC(2100, 6, 1)]) {
    for (const sys of ["lahiri", "raman", "kp"] as const) {
      const sid = siderealSun(ms, sys);
      assert.ok(sid >= 0 && sid < 360);
      near(signed(sid + ayanamshaAt(sys, new Date(ms)) - sunLongitude(new Date(ms))), 0, 1e-9, sys);
      near(ayanamshaOfSystem(ms, sys), ayanamshaAt(sys, new Date(ms)), 1e-12);
    }
  }
  // The modern Lahiri ayanamsha is about 24° (24.2° in 2026), Raman ~1.5° less, KP ~0.1° less.
  const now = Date.UTC(2026, 0, 1);
  near(ayanamshaOfSystem(now, "lahiri"), 24.22, 0.03);
  near(ayanamshaOfSystem(now, "lahiri") - ayanamshaOfSystem(now, "raman"), 1.45, 0.05);
  near(ayanamshaOfSystem(now, "lahiri") - ayanamshaOfSystem(now, "kp"), 0.1, 0.03);
});

test("tropical longitude: equinoxes and solstices match USNO to the model's accuracy", () => {
  const usno: [number, Date][] = [
    [2025, new Date(Date.UTC(2025, 2, 20, 9, 1))],
    [2026, new Date(Date.UTC(2026, 2, 20, 14, 46))],
  ];
  for (const [y, march] of usno) near(seasonPoints(y).march.getTime(), march.getTime(), 20 * MIN, `March ${y}`);
  near(seasonPoints(2025).june.getTime(), Date.UTC(2025, 5, 21, 2, 42), 20 * MIN, "June 2025");
  near(seasonPoints(2025).december.getTime(), Date.UTC(2025, 11, 21, 15, 3), 20 * MIN, "December 2025");
  near(seasonPoints(2026).june.getTime(), Date.UTC(2026, 5, 21, 8, 24), 20 * MIN, "June 2026");
  near(seasonPoints(2026).december.getTime(), Date.UTC(2026, 11, 21, 20, 50), 20 * MIN, "December 2026");
});

test("Lahiri sankranti instants match Drik Panchang to the model's accuracy", () => {
  near(nextSankrantiMs(0, Date.UTC(2025, 2, 1), "lahiri"), ist(2025, 4, 14, 3, 30), 20 * MIN, "Mesha 2025");
  near(nextSankrantiMs(3, Date.UTC(2025, 5, 1), "lahiri"), ist(2025, 7, 16, 17, 40), 20 * MIN, "Karka 2025");
  near(nextSankrantiMs(9, Date.UTC(2026, 11, 20), "lahiri"), ist(2027, 1, 14, 21, 14), 20 * MIN, "Makara 2027");
});

test("root search: the instant is on the boundary, wrap-safe at 360°/0°", () => {
  for (const sys of ["lahiri", "kp", "raman", "surya"] as const) {
    const year = sankrantiYear(2026, sys);
    assert.equal(year.length, 12);
    year.forEach((s, k) => {
      assert.equal(s.rashi, k);
      near(signed(siderealSun(s.ms, sys) - k * 30), 0, 1e-5, `${sys} ${k} on the boundary`);
      // One second either side lands on each side of it — including Mesha, where 359.99° turns to 0.00°.
      assert.equal(rashiIndex(siderealSun(s.ms - 1000, sys)), (k + 11) % 12, `${sys} ${k} before`);
      assert.equal(rashiIndex(siderealSun(s.ms + 1000, sys)), k, `${sys} ${k} after`);
    });
  }
});

test("solar months: consecutive ingress gaps, 29–32 days, summing to a sidereal year", () => {
  const y = sankrantiYear(2025, "lahiri");
  const next = sankrantiYear(2026, "lahiri")[0]!;
  y.forEach((s, k) => near(s.monthMs, (y[k + 1]?.ms ?? next.ms) - s.ms, 1, `month ${k}`));
  y.forEach((s) => assert.ok(s.monthMs > 29 * DAY && s.monthMs < 32 * DAY, `${s.rashi}: ${s.monthMs / DAY}`));
  near(y.reduce((a, s) => a + s.monthMs, 0) / DAY, 365.2564, 0.02, "the twelve make a sidereal year");
  // Near perihelion (January) the Sun is fastest, so the winter months are the shortest.
  const days = y.map((s) => s.monthMs / DAY);
  assert.ok(days[9]! < days[3]!, "Makara (Magh) is shorter than Karka (Shrawan)");
  assert.ok(days[2]! > 31.3 && days[9]! < 29.6, "Mithuna ~31.5 d, Makara ~29.5 d");
  assert.deepEqual(splitDuration(31 * DAY + 10 * 3600000 + 25 * MIN), { d: 31, h: 10, m: 25 });
});

test("sun state: elapsed + remaining spans the month; next boundary and arc left", () => {
  const ms = Date.UTC(2026, 11, 9, 6);
  const st = sunState(ms, "lahiri");
  assert.equal(st.rashi, 7, "9 Dec 2026: the Sun is in sidereal Vrishchika");
  assert.equal(st.nextBoundary, 240);
  near(st.toNextDeg, 240 - st.sidereal, 1e-9);
  near(st.elapsedDays + st.remainingDays, (st.endMs - st.startMs) / DAY, 1e-9);
  assert.ok(st.startMs <= ms && ms < st.endMs);
  // The remaining days come from the root search, not 1°/day: at ~1.01°/day it is shorter than the arc in degrees.
  assert.ok(st.remainingDays < st.toNextDeg);
  near(signed(siderealSun(st.endMs, "lahiri") - 240), 0, 1e-5);
  // Mina → Mesha: the next boundary is 0°, not 360°.
  const mina = sunState(Date.UTC(2026, 3, 1), "lahiri");
  assert.equal(mina.rashi, 11);
  assert.equal(mina.nextBoundary, 0);
});

test("equinox vs Mesha, June solstice vs Karka, December solstice vs Makara (2025)", () => {
  // USNO equinox 20 Mar 09:01 UTC → Drik Mesha 13 Apr 22:00 UTC: 24.54 days.
  const mesha = pairGap(2025, 0, "lahiri");
  near(mesha.gapDays, 24.54, 0.03);
  // USNO solstice 21 Jun 02:42 UTC → Drik Karka 16 Jul 12:10 UTC: 25.39 days (the Sun is slow near aphelion).
  const karka = pairGap(2025, 90, "lahiri");
  near(karka.gapDays, 25.39, 0.03);
  // USNO solstice 21 Dec 15:03 UTC → Makara in January 2026, ~24 days (the Sun is fast near perihelion).
  const makara = pairGap(2025, 270, "lahiri");
  assert.ok(new Date(makara.siderealMs).getUTCMonth() === 0, "Makara falls in January");
  assert.ok(makara.gapDays > 23 && makara.gapDays < 25);
  // The same ~24.2° ayanamsha is a different number of days in each season: never a fixed 24.
  assert.ok(karka.gapDays - makara.gapDays > 0.8);
  for (const p of [mesha, karka, makara]) near(p.ayanamsha, 24.2, 0.1);
  // The 1°/day estimate (~24.6 d) is close in spring, ~0.8 d short in summer and ~0.8 d long in winter.
  for (const p of [karka, makara]) assert.ok(Math.abs(p.gapDays - p.meanDays) > 0.5, "the real interval differs from the 1°/day estimate");
});

test("historical: the gap was smaller in 1900 and Mesha fell earlier", () => {
  const g1900 = pairGap(1900, 0, "lahiri");
  near(g1900.ayanamsha, 22.46, 0.05);
  assert.ok(g1900.gapDays < pairGap(2025, 0, "lahiri").gapDays - 1.5);
  const m1900 = new Date(g1900.siderealMs);
  assert.equal(m1900.getUTCMonth(), 3);
  assert.ok(m1900.getUTCDate() >= 11 && m1900.getUTCDate() <= 13, `${m1900.toISOString()}`);
});

test("Kathmandu civil day: just before and just after local midnight, and the era's offset", () => {
  const before = dayTimeline(npt(2026, 1, 14, 23, 59), 345);
  const after = dayTimeline(npt(2026, 1, 15, 0, 1), 345);
  assert.equal(utcDay(before.civilDay), "2026-01-14");
  assert.equal(utcDay(after.civilDay), "2026-01-15");
  assert.equal(before.nextMidnightMs, after.midnightMs);
  // 18:20 UTC on 14 Jan is already 15 Jan in Nepal: the UTC date and the Nepal date differ.
  assert.equal(utcDay(dayTimeline(Date.UTC(2026, 0, 14, 18, 20)).civilDay), "2026-01-15");
  assert.equal(nepalTzMin(Date.UTC(2026, 0, 1)), 345);
  assert.equal(nepalTzMin(Date.UTC(1960, 0, 1)), 330);
  near(nepalTzMin(Date.UTC(1900, 0, 1)), 341.27, 0.01);
});

test("sunrise and phase: before sunrise, daytime, after sunset (Kathmandu)", () => {
  const t = dayTimeline(npt(2026, 4, 14, 12, 4));
  // Kathmandu sunrise in mid-April is about 05:40 NPT, sunset about 18:25.
  near(t.sunriseMs!, npt(2026, 4, 14, 5, 41), 8 * MIN, "sunrise");
  near(t.sunsetMs!, npt(2026, 4, 14, 18, 26), 8 * MIN, "sunset");
  assert.equal(t.phase, "daytime");
  assert.equal(dayTimeline(npt(2026, 7, 16, 3, 0)).phase, "beforeSunrise");
  assert.equal(dayTimeline(npt(2026, 1, 14, 21, 0)).phase, "afterSunset");
});

test("month opening: civil day, Karka before sunrise → day before, Makara after sunset → day after", () => {
  const karka = monthOpening(3, npt(2026, 7, 17, 2, 30));
  assert.equal(karka.rule, "karkaBeforeSunrise");
  assert.equal(utcDay(karka.openingDay), "2026-07-16");
  const makara = monthOpening(9, npt(2026, 1, 14, 21, 0));
  assert.equal(makara.rule, "makaraAfterSunset");
  assert.equal(utcDay(makara.openingDay), "2026-01-15");
  const mesha = monthOpening(0, npt(2026, 4, 14, 3, 0));
  assert.equal(mesha.rule, "civilDay", "the shift is only for Karka and Makara");
  assert.equal(utcDay(mesha.openingDay), "2026-04-14");
  const dayKarka = monthOpening(3, npt(2026, 7, 16, 14, 0));
  assert.equal(dayKarka.rule, "civilDay");
});

test("Nepali calendar: the Surya Siddhanta Mesha 2026 opens Baisakh 1, 2083, as the table says", () => {
  const mesha = sankrantiYear(2026, "surya")[0]!;
  near(mesha.ms, npt(2026, 4, 14, 12, 4), 2 * MIN, "printed patro: 12:04 NPT");
  const open = monthOpening(0, mesha.ms);
  assert.deepEqual([open.bs?.year, open.bs?.month, open.bs?.day], [2083, 1, 1]);
  assert.equal(utcDay(officialMonthStart(2026, 0)), "2026-04-14");
  // Magh 1, 2082 (the Makara of the solar year that began in April 2025) is 15 Jan 2026.
  assert.equal(utcDay(officialMonthStart(2025, 9)), "2026-01-15");
  const makara = sankrantiYear(2025, "surya")[9]!;
  assert.equal(utcDay(monthOpening(9, makara.ms).openingDay), "2026-01-15");
  // Every Surya month of 2083 opens on the table's own 1 gate, or within a day of it (sunrise models differ).
  sankrantiYear(2026, "surya").forEach((s) => {
    const ours = monthOpening(s.rashi, s.ms).openingDay.getTime();
    const table = officialMonthStart(2026, s.rashi)!.getTime();
    assert.ok(Math.abs(ours - table) <= DAY, `rashi ${s.rashi}`);
  });
  assert.equal(officialMonthStart(2990, 0), null, "outside the table: no date is invented");
});
