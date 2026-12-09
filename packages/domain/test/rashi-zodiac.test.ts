import { test } from "node:test";
import assert from "node:assert/strict";
import {
  RASHIS,
  RASHI_BOUNDARIES,
  ayanamshaOf,
  degreeInRashi,
  ingressesFrom,
  matchesRashi,
  nextIngress,
  rashiIndex,
  rashiRange,
  rashisOfElement,
  rashisOfLord,
  rashisOfQuality,
  sunLonIn,
  toSidereal,
  toTropical,
  yearIngresses,
} from "../src/learn/rashi-zodiac";

const near = (a: number, b: number, tol: number, msg = "") => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} vs ${b}`);

test("twelve equal 30° divisions cover 360° with no gap", () => {
  assert.equal(RASHIS.length, 12);
  let sum = 0;
  RASHIS.forEach((r, i) => {
    const { from, to } = rashiRange(i);
    assert.equal(to - from, 30);
    assert.equal(from, i * 30);
    if (i > 0) assert.equal(from, rashiRange(i - 1).to);
    sum += to - from;
  });
  assert.equal(sum, 360);
  assert.deepEqual(RASHI_BOUNDARIES, [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]);
});

test("degree → rashi, with boundaries belonging to the sign they open", () => {
  assert.equal(rashiIndex(0), 0);
  assert.equal(rashiIndex(29.999999), 0);
  assert.equal(rashiIndex(30), 1);
  assert.equal(rashiIndex(60), 2);
  assert.equal(rashiIndex(359.9999), 11);
  assert.equal(rashiIndex(360), 0);
  assert.equal(rashiIndex(-0.5), 11);
  assert.equal(rashiIndex(-1e-9), 11);
  assert.equal(rashiIndex(725), 0);
  near(degreeInRashi(45.5), 15.5, 1e-12);
  near(degreeInRashi(360), 0, 1e-12);
  for (let i = 0; i < 12; i++) assert.equal(rashiIndex(i * 30 + 15), i);
});

test("tropical ↔ sidereal conversion through the ayanamsha", () => {
  assert.equal(toSidereal(30, 24), 6);
  assert.equal(toSidereal(10, 24), 346);
  assert.equal(toTropical(346, 24), 10);
  assert.equal(toTropical(350, 24), 14);
  for (const lon of [0, 12.3, 179.99, 300, 359.9]) near(toTropical(toSidereal(lon, 24.2), 24.2), lon, 1e-9);
  // Sun at the March equinox: tropical 0°, sidereal 360° − ayanamsha (Meena).
  assert.equal(rashiIndex(toSidereal(0, 24.2)), 11);
});

test("ayanamsha: Lahiri ≈ 24.2° in 2026, conventions differ by under 2°", () => {
  const d = new Date(Date.UTC(2026, 0, 1));
  near(ayanamshaOf("lahiri", d), 24.2, 0.1);
  for (const m of ["true_citra", "raman", "kp", "true_pushya"] as const) near(ayanamshaOf(m, d), ayanamshaOf("lahiri", d), 2, m);
});

test("the Sun's sidereal longitude applies the ayanamsha", () => {
  const d = new Date(Date.UTC(2026, 3, 1));
  near(sunLonIn(d, "sidereal"), (sunLonIn(d, "tropical") - ayanamshaOf("lahiri", d) + 360) % 360, 1e-9);
});

test("traditional classifications match the classical scheme", () => {
  const want: [string, string, string, string][] = [
    ["मेष", "chara", "agni", "mars"],
    ["वृषभ", "sthira", "prithvi", "venus"],
    ["मिथुन", "dvisvabhava", "vayu", "mercury"],
    ["कर्कट", "chara", "jala", "moon"],
    ["सिंह", "sthira", "agni", "sun"],
    ["कन्या", "dvisvabhava", "prithvi", "mercury"],
    ["तुला", "chara", "vayu", "venus"],
    ["वृश्चिक", "sthira", "jala", "mars"],
    ["धनु", "dvisvabhava", "agni", "jupiter"],
    ["मकर", "chara", "prithvi", "saturn"],
    ["कुम्भ", "sthira", "vayu", "saturn"],
    ["मीन", "dvisvabhava", "jala", "jupiter"],
  ];
  want.forEach(([ne, q, e, l], i) => assert.deepEqual([RASHIS[i]!.ne, RASHIS[i]!.quality, RASHIS[i]!.element, RASHIS[i]!.lord], [ne, q, e, l]));
  assert.deepEqual(rashisOfQuality("chara"), [0, 3, 6, 9]);
  assert.deepEqual(rashisOfQuality("sthira"), [1, 4, 7, 10]);
  assert.deepEqual(rashisOfQuality("dvisvabhava"), [2, 5, 8, 11]);
  assert.deepEqual(rashisOfElement("agni"), [0, 4, 8]);
  assert.deepEqual(rashisOfElement("prithvi"), [1, 5, 9]);
  assert.deepEqual(rashisOfElement("vayu"), [2, 6, 10]);
  assert.deepEqual(rashisOfElement("jala"), [3, 7, 11]);
  assert.deepEqual(RASHIS.map((r) => r.odd), [true, false, true, false, true, false, true, false, true, false, true, false]);
});

test("planetary rulership: seven grahas, Sun and Moon one sign each", () => {
  assert.deepEqual(rashisOfLord("sun"), [4]);
  assert.deepEqual(rashisOfLord("moon"), [3]);
  assert.deepEqual(rashisOfLord("mars"), [0, 7]);
  assert.deepEqual(rashisOfLord("mercury"), [2, 5]);
  assert.deepEqual(rashisOfLord("jupiter"), [8, 11]);
  assert.deepEqual(rashisOfLord("venus"), [1, 6]);
  assert.deepEqual(rashisOfLord("saturn"), [9, 10]);
});

test("search by Nepali, English and IAST names", () => {
  assert.ok(matchesRashi(RASHIS[7]!, "वृश्चिक"));
  assert.ok(matchesRashi(RASHIS[7]!, "scorp"));
  assert.ok(matchesRashi(RASHIS[7]!, "vrscika"));
  assert.ok(!matchesRashi(RASHIS[7]!, "leo"));
});

test("sidereal Mesha sankranti falls on 13–15 April; tropical on the March equinox", () => {
  for (const y of [2024, 2025, 2026, 2027]) {
    const sid = new Date(nextIngress(0, Date.UTC(y, 2, 1), "sidereal"));
    assert.equal(sid.getUTCMonth(), 3, `${y}`);
    assert.ok(sid.getUTCDate() >= 13 && sid.getUTCDate() <= 15, `${y} ${sid.toISOString()}`);
    const trop = new Date(nextIngress(0, Date.UTC(y, 2, 1), "tropical"));
    assert.equal(trop.getUTCMonth(), 2);
    assert.ok(trop.getUTCDate() >= 19 && trop.getUTCDate() <= 21, `${y} ${trop.toISOString()}`);
    // At the found instant the Sun is on the boundary.
    near(sunLonIn(sid, "sidereal") % 360, 0, 1e-4);
  }
});

test("a year's ingresses: twelve, in sign order, 29–32 days apart", () => {
  const list = yearIngresses(2026, "sidereal");
  assert.equal(list.length, 12);
  list.forEach((g, i) => {
    assert.equal(g.rashi, i);
    near(sunLonIn(new Date(g.ms), "sidereal"), i * 30, 1e-3);
    if (i > 0) {
      const days = (g.ms - list[i - 1]!.ms) / 86400000;
      assert.ok(days > 29 && days < 32, `${i} ${days}`);
    }
  });
  // From any instant the next ingress comes first.
  const from = Date.UTC(2026, 5, 1);
  const next = ingressesFrom(from, "sidereal")[0]!;
  assert.ok(next.ms > from && next.ms - from < 32 * 86400000);
});
