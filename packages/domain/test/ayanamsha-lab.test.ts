// /learn/sidereal-vs-tropical: one sky, two zero points. Reference values are the
// Swiss Ephemeris (fixtures/ayanamsha-swiss.json, recorded on the production box),
// published convention facts (zero years, the Raman/KP offsets from Lahiri),
// and plain geometry (12 × 30°, 27 × 13°20′, 108 × 3°20′).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  AYAN_SYSTEMS,
  MEAN_SUN_DEG_PER_DAY,
  NAKSHATRA_SPAN,
  PADA_SPAN,
  ayanamshaAt,
  ayanamshaRate,
  compareSystems,
  dateOfYear,
  divisionOf,
  fullMoonInfo,
  ingressGapDays,
  meanDays,
  nakshatrasInRashi,
  rashiBySystem,
  rashisOfNakshatra,
  readingOf,
  sunriseLagna,
  toSidereal,
  zeroYear,
} from "../src/learn/ayanamsha-lab";
import { bodyAt } from "../src/learn/sky-rotation";

const near = (a: number, b: number, tol: number, msg = "") => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} vs ${b}`);
const swiss = JSON.parse(readFileSync(new URL("./fixtures/ayanamsha-swiss.json", import.meta.url), "utf8")) as { jd: number[]; modes: Record<string, number[]> };
const fromJd = (jd: number) => new Date((jd - 2440587.5) * 86400000);
const KTM = { lat: 27.7172, lon: 85.324, tz: 345 };

test("sidereal = tropical − ayanamsha, wrapped into [0°, 360°)", () => {
  assert.equal(toSidereal(100, 24), 76);
  near(toSidereal(10, 24.2), 345.8, 1e-9, "wraps below 0°");
  near(toSidereal(359.9, -0.2), 0.1, 1e-9, "wraps above 360°");
  assert.equal(toSidereal(24, 24), 0);
  for (const t of [0, 0.5, 123.456, 359.999]) {
    const s = toSidereal(t, 24.2);
    assert.ok(s >= 0 && s < 360);
  }
});

test("rashi boundaries: 0°, 29°59′59″, 30°, 359°59′59″", () => {
  const s = 1 / 3600;
  assert.equal(divisionOf(0).rashi, 0);
  assert.equal(divisionOf(30 - s).rashi, 0);
  assert.equal(divisionOf(30).rashi, 1, "a boundary belongs to the sign it opens");
  assert.equal(divisionOf(360 - s).rashi, 11);
  assert.equal(divisionOf(360).rashi, 0);
  near(divisionOf(45).degInRashi, 15, 1e-9);
});

test("nakshatra and pada: 27 × 13°20′ and 108 × 3°20′ make 360°", () => {
  near(NAKSHATRA_SPAN * 27, 360, 1e-9);
  near(NAKSHATRA_SPAN, 13 + 20 / 60, 1e-12);
  near(PADA_SPAN, 3 + 20 / 60, 1e-12);
  assert.deepEqual(divisionOf(0), { rashi: 0, degInRashi: 0, nakshatra: 0, pada: 1 });
  // 13°20′ opens Bharani; 26°40′ opens Krittika; Mesha ends in Krittika's first pada.
  assert.equal(divisionOf(13 + 20 / 60).nakshatra, 1);
  assert.equal(divisionOf(26 + 40 / 60).nakshatra, 2);
  assert.equal(divisionOf(29.99).pada, 1);
  assert.equal(divisionOf(30).pada, 2, "Vrishabha opens with Krittika's second pada");
  const last = divisionOf(360 - 1e-7);
  assert.equal(last.nakshatra, 26);
  assert.equal(last.pada, 4);
});

test("a rashi holds 2¼ nakshatras, and boundaries need not coincide", () => {
  assert.deepEqual(nakshatrasInRashi(0), [0, 1, 2], "Mesha: Ashvini, Bharani, Krittika");
  assert.deepEqual(nakshatrasInRashi(1), [2, 3, 4], "Vrishabha: Krittika, Rohini, Mrigashira");
  assert.deepEqual(rashisOfNakshatra(2), [0, 1], "Krittika is cut by the Mesha/Vrishabha boundary");
  assert.deepEqual(rashisOfNakshatra(0), [0]);
  // Every 4th rashi boundary (120°) lands on a nakshatra boundary; the others do not.
  assert.ok(Math.abs((120 / NAKSHATRA_SPAN) % 1) < 1e-9);
  assert.ok(Math.abs((30 / NAKSHATRA_SPAN) % 1) > 0.1);
});

test("Lahiri, Raman and KP match the Swiss Ephemeris 1900–2100 (mean equinox, within 20″)", () => {
  // Swiss adds nutation to the ayanamsha (≤ 17.2″ in longitude); it cancels in sidereal places, so allow for it.
  for (const mode of AYAN_SYSTEMS) {
    swiss.jd.forEach((jd, i) => near(ayanamshaAt(mode, fromJd(jd)) * 3600, swiss.modes[mode]![i]! * 3600, 20, `${mode} ${jd}`));
  }
});

test("the conventions differ from Lahiri by their published offsets, not a fixed 24°", () => {
  const rows = compareSystems(new Date(Date.UTC(2026, 0, 1)));
  const by = Object.fromEntries(rows.map((r) => [r.mode, r]));
  near(by.lahiri!.deg, 24.22, 0.02, "Lahiri at 2026.0");
  near(by.raman!.vsLahiri, -1.446, 0.01, "Raman is about 1°27′ less");
  near(by.kp!.vsLahiri * 60, -5.8, 0.2, "KP is about 6′ less");
  // The gap between conventions is constant to the arcsecond across centuries (same precession).
  const old = compareSystems(dateOfYear(1600));
  near(Object.fromEntries(old.map((r) => [r.mode, r.vsLahiri])).raman!, by.raman!.vsLahiri, 0.001);
});

test("the ayanamsha grows ~50.3″ a year and its zero year is Lahiri ≈ 285 CE, KP ≈ 291 CE, Raman ≈ 397 CE", () => {
  near(ayanamshaRate("lahiri", new Date(Date.UTC(2026, 0, 1))), 50.29, 0.05);
  near(zeroYear("lahiri"), 285, 3);
  near(zeroYear("kp"), 291, 3);
  near(zeroYear("raman"), 397, 9);
  // Signed before the zero year (no 359° wrap).
  assert.ok(ayanamshaAt("lahiri", dateOfYear(0)) < 0);
  near(ayanamshaAt("lahiri", dateOfYear(1000)) - ayanamshaAt("lahiri", dateOfYear(0)), (1000 * 50.2) / 3600, 0.25, "about 14° per thousand years");
});

test("one planet, two readings: same body and instant, frames differ by exactly the ayanamsha", () => {
  const d = new Date(Date.UTC(2026, 11, 9, 6));
  for (const body of ["sun", "moon", "mars", "saturn"] as const) {
    const r = readingOf(body, d, "lahiri");
    assert.equal(r.tropical, bodyAt(body, d).lon, "the physical position is untouched");
    near(((r.tropical - r.sidereal - r.ayanamsha) % 360 + 360) % 360, 0, 1e-9);
  }
  // Each convention only moves the zero: tropical is shared.
  const a = readingOf("jupiter", d, "lahiri");
  const b = readingOf("jupiter", d, "raman");
  assert.equal(a.tropical, b.tropical);
  near(b.sidereal - a.sidereal, 1.446, 0.01);
});

test("a body near a boundary can get different rashis from different conventions", () => {
  // Pick an instant when the Sun sits 0.7° into a Lahiri rashi: Raman (1.45° less) puts it 2.15° in, KP 0.8° in — all the same sign.
  // Then a Sun 1° before a Lahiri boundary: Raman already counts the next sign.
  const d0 = Date.UTC(2026, 3, 1);
  let found = false;
  for (let t = d0; t < d0 + 40 * 86400000; t += 3600000) {
    const lah = readingOf("sun", new Date(t), "lahiri").sid.degInRashi;
    if (lah > 29 && lah < 29.2) {
      const r = rashiBySystem("sun", new Date(t));
      assert.equal(r.raman, (r.lahiri + 1) % 12);
      assert.equal(r.kp, r.lahiri);
      found = true;
      break;
    }
  }
  assert.ok(found);
});

test("1° and 30°: an angle, and the mean Sun's days for it", () => {
  near(MEAN_SUN_DEG_PER_DAY, 0.98561, 1e-5);
  near(meanDays(30), 30.44, 0.01);
  near(meanDays(24.23), 24.58, 0.02);
  // The real gap between paired ingresses varies with the season (the Sun's speed varies).
  const gaps = [0, 3, 6, 9].map((k) => ingressGapDays(2026, k, "lahiri"));
  for (const g of gaps) assert.ok(g > 23 && g < 26.2, String(g));
  assert.ok(Math.max(...gaps) - Math.min(...gaps) > 1, "not a constant day count");
  assert.ok(gaps[3]! < gaps[1]!, "shorter in winter (Sun fast near perihelion), longer in summer");
});

test("sunrise lagna: close to the Sun's rashi but not identical", () => {
  // Kathmandu, a mid-sign day: the rising point is about a degree behind the Sun.
  const mid = sunriseLagna(new Date(Date.UTC(2026, 11, 9, 6)), KTM.lat, KTM.lon, KTM.tz, "lahiri")!;
  assert.ok(mid.lead < 0 && mid.lead > -3, String(mid.lead));
  assert.ok(mid.sameRashi);
  // The day after a sankranti the Sun has entered the new sign but the sunrise lagna can still be in the old one.
  let split = 0;
  for (let k = 0; k < 365; k++) {
    const r = sunriseLagna(new Date(Date.UTC(2026, 0, 1 + k, 6)), KTM.lat, KTM.lon, KTM.tz, "lahiri")!;
    if (!r.sameRashi) split++;
  }
  assert.ok(split > 0 && split < 40, `${split} days of 365 differ`);
  // Further north the horizon cuts the ecliptic at a shallower angle: the lag grows.
  const north = sunriseLagna(new Date(Date.UTC(2026, 11, 9, 6)), 60, 10, 60, "lahiri")!;
  assert.ok(Math.abs(north.lead) > Math.abs(mid.lead));
});

test("full Moon stands opposite the Sun and names a month by its nakshatra", () => {
  const f = fullMoonInfo(Date.UTC(2026, 3, 20), "lahiri");
  near(((f.moonSidereal - f.sunSidereal) % 360 + 360) % 360, 180, 0.05);
  // Late April–May 2026: Sun in Mesha, full Moon near Vishakha → Vaishakha (index 1).
  assert.equal(f.month, 1);
  assert.ok(f.offNaming < 7);
});
