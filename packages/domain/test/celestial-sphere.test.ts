import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ascendantLongitude,
  eclipticVec,
  equatorialToecliptic,
  equatorialVec,
  formatDms,
  formatHms,
  greenwichSiderealDeg,
  midheavenLongitude,
  obliquityAt,
  signRisingHours,
  skyAt,
  vecToAltAz,
  vecToEcliptic,
  vecToEquatorial,
} from "../src/learn/celestial-sphere";

const near = (a: number, b: number, tol: number, msg = "") => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} vs ${b}`);
const nearAngle = (a: number, b: number, tol: number, msg = "") => near(((a - b + 540) % 360) - 180, 0, tol, msg);

test("GMST matches Meeus example 12.a (1987 Apr 10, 0h UT = 13h10m46.3668s)", () => {
  const g = greenwichSiderealDeg(new Date(Date.UTC(1987, 3, 10, 0, 0, 0)));
  near(g, (13 + 10 / 60 + 46.3668 / 3600) * 15, 0.0002);
  assert.equal(formatHms(g), "13h 10m 46s");
});

test("obliquity at J2000 is 23.4393°", () => {
  near(obliquityAt(new Date(Date.UTC(2000, 0, 1, 12))), 23.4392911, 1e-4);
});

test("equatorial ↔ ecliptic round trip agrees with the horizon module and Meeus 13.a (Pollux)", () => {
  // Meeus 13.a: α = 116.328942°, δ = +28.026183°, ε = 23.4392911° → λ = 113.215630°, β = +6.684170°.
  const v = equatorialVec(116.328942, 28.026183);
  const ecl = vecToEcliptic(v, 23.4392911);
  near(ecl.lon, 113.21563, 1e-5);
  near(ecl.lat, 6.68417, 1e-5);
  const back = vecToEquatorial(eclipticVec(ecl.lon, ecl.lat, 23.4392911));
  near(back.ra, 116.328942, 1e-7);
  near(back.dec, 28.026183, 1e-7);
  const other = equatorialToecliptic({ ra: 116.328942, dec: 28.026183 }, 23.4392911);
  near(other.lon, ecl.lon, 1e-7);
});

test("ascendant is on the horizon, in the east, and rising — at every latitude it exists", () => {
  const eps = 23.4392911;
  for (const lat of [-85, -66.6, -45, -10, 0, 12.5, 27.7, 51.5, 66, 70, 80]) {
    for (let lst = 0; lst < 360; lst += 7.3) {
      const asc = ascendantLongitude(lst, lat, eps);
      if (asc === null) continue;
      const { alt, az } = vecToAltAz(eclipticVec(asc, 0, eps), lat, lst);
      near(alt, 0, 1e-7, `alt lat=${lat} lst=${lst}`);
      assert.ok(az > 0 && az < 180, `east lat=${lat} lst=${lst} az=${az}`);
    }
  }
});

test("outside the polar circles it equals the classical ascendant formula", () => {
  const eps = 23.4392911;
  const R = Math.PI / 180;
  for (const lat of [-60, -20, 0, 27.7172, 45, 60]) {
    for (let lst = 0; lst < 360; lst += 11) {
      const r = lst * R;
      const classic = (Math.atan2(Math.cos(r), -(Math.sin(r) * Math.cos(eps * R) + Math.tan(lat * R) * Math.sin(eps * R))) / R + 360) % 360;
      nearAngle(ascendantLongitude(lst, lat, eps)!, classic, 1e-7, `lat=${lat} lst=${lst}`);
    }
  }
});

test("at the equator with RAMC 0 the ascendant is 90° (Cancer 0) and the MC is 0°", () => {
  near(ascendantLongitude(0, 0, 23.44)!, 90, 1e-9);
  near(midheavenLongitude(0, 23.44), 0, 1e-9);
  near(midheavenLongitude(90, 23.44), 90, 1e-9);
});

test("no ascendant at a pole", () => {
  assert.equal(ascendantLongitude(100, 90, 23.44), null);
  assert.equal(ascendantLongitude(100, -90, 23.44), null);
});

test("sign rising times: 24 sidereal hours in all; short and long ascension signs at Kathmandu", () => {
  const h = signRisingHours(27.7172, 23.44);
  near(h.reduce((a, b) => a + b, 0), 24, 1e-6);
  // Northern hemisphere: Aries and Pisces rise fastest; Leo to Scorpio slowest (Leo and Scorpio longest at 27.7°N).
  assert.ok(h[0]! < 1.6 && h[11]! < 1.6, `fast ${h[0]} ${h[11]}`);
  assert.ok(h[5]! > 2.2 && h[6]! > 2.2 && h[4]! >= Math.max(...h) - 1e-9 && h[7]! >= Math.max(...h) - 1e-9, `slow ${h[5]} ${h[6]}`);
  near(h[0]!, h[11]!, 0.01); // symmetric about the equinox
  // At the equator every sign rises in close to two hours (1.86–2.15 h: the obliquity alone).
  for (const x of signRisingHours(0, 23.44)) assert.ok(x > 1.85 && x < 2.16, `equator ${x}`);
  // Southern hemisphere mirrors it: Aries slow, Virgo fast.
  const s = signRisingHours(-27.7172, 23.44);
  near(s[0]!, h[6]!, 0.01);
});

test("skyAt: Kathmandu instant agrees with an independent hand computation", () => {
  // 2026-01-01 00:00 NPT = 2025-12-31 18:15 UT, Kathmandu 27.7172 N, 85.324 E.
  const date = new Date(Date.UTC(2025, 11, 31, 18, 15));
  const s = skyAt(date, 27.7172, 85.324);
  near(s.lst, (s.gmst + 85.324) % 360, 1e-9);
  near(s.meridianRa, s.lst, 0);
  assert.ok(s.ascTropical !== null && s.ascSidereal !== null);
  near(((s.ascTropical - s.ascSidereal + 360) % 360), s.ayanamsha, 1e-9);
  near(s.ayanamsha, 24.22, 0.05); // Lahiri in 2026 is about 24°13′
  // Sun on 1 Jan is near 280° tropical (Capricorn 10°).
  near(s.sunLon, 280.5, 0.6);
});

test("formatting", () => {
  assert.equal(formatHms(15), "01h 00m 00s");
  assert.equal(formatHms(359.99999), "00h 00m 00s");
  assert.equal(formatDms(-12.5), "−12° 30′ 00″");
  assert.equal(formatDms(23.4392911), "+23° 26′ 21″");
});

test("ascendant, MC and Lahiri ayanamsha agree with the Swiss Ephemeris (swe.houses, pyswisseph 2.10)", () => {
  // [UT y, m, d, hours, lat, lon E] → Swiss asc, MC, ayanamsha. The ≤0.02° gap is nutation, which this model leaves out.
  const cases: [number, number, number, number, number, number, number, number, number][] = [
    [2025, 12, 31, 18.25, 27.7172, 85.324, 188.4284, 98.7288, 24.2203],
    [2000, 1, 1, 12, 51.4779, -0.0015, 24.2629, 279.6097, 23.8571],
    [1990, 6, 21, 3.5, -33.8688, 151.2093, 213.7846, 111.0765, 23.724],
    [2026, 3, 20, 6, 69.6492, 18.9553, 303.9254, 285.4316, 24.2233],
    [2015, 9, 10, 22.75, 64.1466, -21.9426, 99.6802, 306.5677, 24.0763],
    [2010, 1, 15, 9, -54.8, -68.3, 300.3975, 181.5375, 23.9973],
  ];
  for (const [y, m, d, h, lat, lon, asc, mc, aya] of cases) {
    const s = skyAt(new Date(Date.UTC(y, m - 1, d) + h * 3600e3), lat, lon);
    nearAngle(s.ascTropical!, asc, 0.03, `asc ${lat},${lon}`);
    nearAngle(s.mc, mc, 0.03, `mc ${lat},${lon}`);
    near(s.ayanamsha, aya, 0.001, `ayanamsha ${y}`);
  }
});

test("next equinox and solstice land on their dates (2026 March equinox 20 Mar 14:46 UT, June solstice 21 Jun 08:24 UT)", async () => {
  const { nextSunLongitude } = await import("../src/learn/celestial-sphere");
  const from = new Date(Date.UTC(2026, 0, 1));
  near(nextSunLongitude(from, 0).getTime(), Date.UTC(2026, 2, 20, 14, 46), 20 * 60e3);
  near(nextSunLongitude(from, 90).getTime(), Date.UTC(2026, 5, 21, 8, 24), 20 * 60e3);
});
