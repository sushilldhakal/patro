// /learn/year-begins-baisakh. References: USNO perihelion/aphelion (2026: 3 Jan 17 UT,
// 147.10 million km; 6 Jul 17 UT, 152.09 million km) and solstice; the Lahiri zero
// year (~285 CE, both zodiacs together); the chapter's own table (Baisakh 1 ~20-21 Apr
// in 2500, ~27-28 Apr in 3000), and the six-ṛtu definitions.
import { test } from "node:test";
import assert from "node:assert/strict";

import { apsidesRow, driftDaysPerCentury, epochRow, inBsTable, rituOfBsMonth, sayanaRitu, seasonsInMonths } from "../src/learn/baisakh-lab";

const near = (a: number, b: number, tol: number, msg = "") => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} vs ${b}`);
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

test("285 CE: Mesha sankranti on the March equinox, the Sun on the equator, day = night", () => {
  const r = epochRow(285, "lahiri");
  near(r.gapDays, 0, 1, "same day");
  near(r.ayanamsha, 0, 1);
  near(r.declAtMesha, 0, 0.5);
  near(r.dayHoursAtMesha, 12.1, 0.15, "12 h plus refraction");
});

test("the new year slides later: 2026, 2500, 3000, about 1.4 days a century", () => {
  near(epochRow(2026, "lahiri").gapDays, 24.55, 0.05);
  assert.equal(day(epochRow(2026, "lahiri").meshaMs), "2026-04-14");
  assert.match(day(epochRow(2500, "lahiri").meshaMs), /^2500-04-2[01]$/);
  assert.match(day(epochRow(3000, "lahiri").meshaMs), /^3000-04-2[78]$/);
  near(driftDaysPerCentury(2026, "lahiri"), 1.4, 0.05);
  // Before the zero year the sankranti came first: the gap is negative.
  assert.ok(epochRow(100, "lahiri").gapDays < -1);
});

test("apsides 2026: perihelion ~3 Jan at 147.1 Mkm, aphelion ~6 Jul at 152.1 Mkm, in sidereal Mithuna ~19°", () => {
  const a = apsidesRow(2026, "lahiri");
  near(a.perihelion.ms, Date.UTC(2026, 0, 3, 17), 1.5 * 86400000, "perihelion");
  near(a.aphelion.ms, Date.UTC(2026, 6, 6, 17), 2 * 86400000, "aphelion");
  near(a.perihelion.distanceMkm, 147.1, 0.1);
  near(a.aphelion.distanceMkm, 152.1, 0.1);
  assert.equal(a.aphelion.rashi, 2);
  near(a.aphelion.degInRashi, 19, 2);
  near(a.perihelion.speed, 1.019, 0.003, "fastest near perihelion");
  near(a.aphelion.speed, 0.953, 0.003, "slowest near aphelion");
  near(a.perihelionAfterSolstice, 13, 1.5);
});

test("equinoxes and solstices in the sidereal months (2026, Lahiri)", () => {
  const s = seasonsInMonths(2026, "lahiri");
  assert.deepEqual(s.map((e) => e.rashi), [11, 2, 5, 8], "Mina, Mithuna, Kanya, Dhanu");
  for (const e of s) near(e.degInRashi, 5.8, 0.5, e.event);
  // Uttar ayanant 2026 is Asar 7 in the BS table (21 Jun 2026).
  assert.deepEqual([s[1]!.bs?.month, s[1]!.bs?.day], [3, 7]);
  assert.equal(inBsTable(Date.UTC(3100, 0, 1)), false, "no BS date is invented past the table");
});

test("six ṛtus: by the Sun's tropical place, and by the texts' month names", () => {
  assert.equal(sayanaRitu(0), 0, "equinox: Vasanta");
  assert.equal(sayanaRitu(330), 0, "tropical Mina: Vasanta");
  assert.equal(sayanaRitu(329.9), 5, "Shishira before it");
  assert.equal(sayanaRitu(90), 2, "June solstice opens Varsha");
  assert.equal(sayanaRitu(270), 5, "December solstice opens Shishira");
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(rituOfBsMonth), [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 0]);
});
