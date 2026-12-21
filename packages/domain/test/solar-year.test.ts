import { test } from "node:test";
import assert from "node:assert/strict";
import { sunLongitude, wrap360 } from "../src/learn/celestial-sphere";
import { adToBS } from "../src/calendar/bs-calendar";
import {
  AYANAMSHA_MODES,
  SIDEREAL_YEAR_DAYS,
  SURYA_YEAR_DAYS,
  accumulate,
  ayanamshaOf,
  equinoxStarAngle,
  gapFromPrecessionDays,
  measuredYear,
  nepalCivilDay,
  nextSankranti,
  poleStarFrame,
  precessionArcsec,
  precessionPeriodYears,
  precessionRateArcsecPerYear,
  previousSankranti,
  sankrantisFrom,
  siderealLongitude,
  splitDays,
  starFrameLongitude,
  sunSidereal,
  suryaSunLongitude,
  suryaTithi,
  tropicalYearDays,
  yearGapDays,
} from "../src/learn/solar-year";

const near = (a: number, b: number, tol: number, msg = "") => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} vs ${b}`);

test("tropical, sidereal and Surya Siddhanta years: 365d 5h 48m 45s, 365d 6h 9m 10s, 365d 6h 12m 37s", () => {
  const t = splitDays(tropicalYearDays());
  assert.deepEqual([t.d, t.h, t.m, Math.round(t.s)], [365, 5, 48, 45]);
  const s = splitDays(SIDEREAL_YEAR_DAYS);
  assert.deepEqual([s.d, s.h, s.m, Math.round(s.s)], [365, 6, 9, 10]);
  const ss = splitDays(SURYA_YEAR_DAYS);
  assert.deepEqual([ss.d, ss.h, ss.m, Math.round(ss.s)], [365, 6, 12, 37]);
  // The tropical year shortens by about half a second a century.
  near((tropicalYearDays(-1) - tropicalYearDays(1)) * 86400 / 2, 0.53, 0.01, "change per century");
});

test("annual gap: 20 m 24.6 s, and precession predicts the same gap", () => {
  near(yearGapDays() * 86400, 1224.6, 0.1, "gap seconds");
  near(gapFromPrecessionDays() * 86400, yearGapDays() * 86400, 0.1, "gap from 50.29″");
  near(precessionRateArcsecPerYear(), 50.288, 0.001, "rate");
  near(precessionPeriodYears(), 25772, 1, "period");
  // The Surya Siddhanta year is 3 m 27 s longer than the modern sidereal year, 23 m 51 s longer than the tropical.
  near((SURYA_YEAR_DAYS - SIDEREAL_YEAR_DAYS) * 1440, 3.45, 0.01);
  near((SURYA_YEAR_DAYS - tropicalYearDays(0.26)) * 1440, 23.86, 0.01);
});

test("accumulation: a day in ~70.5 years, a degree in ~71.6 years, ~28° in 2000 years", () => {
  const one = accumulate(1);
  near(one.gapMinutes, 20.41, 0.01);
  near(one.angleDeg * 3600, 50.3, 0.05);
  near(one.yearsPerDay, 70.55, 0.05);
  near(one.yearsPerDegree, 71.58, 0.05);
  const hundred = accumulate(100);
  near(hundred.gapDays * 24, 34.0, 0.05, "hours in a century");
  near(hundred.angleDeg, 1.397, 0.002);
  near(accumulate(2000).angleDeg, 28.06, 0.02);
  // Linear in years to first order (the gap itself grows ~0.5 s a century).
  near(accumulate(500).gapDays, 5 * hundred.gapDays, 0.01);
});

test("precession: the equinox slides west against the stars, the pole walks round the ecliptic pole", () => {
  near(precessionArcsec(1), 5029.9, 0.1);
  const j2000 = new Date(Date.UTC(2000, 0, 1, 12));
  near(equinoxStarAngle(j2000), 0, 1e-6);
  // A century later the equinox sits 1.397° west (smaller longitude) of where it was among the stars.
  near(equinoxStarAngle(new Date(Date.UTC(2100, 0, 1, 12))) - 360, -1.397, 0.002);
  // A star's longitude of date grows by the precession while its star-frame longitude stays put.
  near(starFrameLongitude(100 + 1.397, new Date(Date.UTC(2100, 0, 1, 12))), 100, 0.002);
  const pole = poleStarFrame(j2000);
  near(pole.lon, 90, 1e-6);
  near(pole.lat, 66.56, 0.01);
  // Some 13,000 years on, the pole is on the far side of the ecliptic pole (a picture: the series is carried past ±3000 years at its edge rate).
  near(wrap360(poleStarFrame(new Date(Date.UTC(2000 + 12886, 0, 1))).lon), 270, 3);
});

test("ayanamsha: sidereal = tropical − ayanamsha, normalised; conventions differ by up to ~1.5°", () => {
  near(siderealLongitude(10, 24.2), 345.8, 1e-9);
  near(siderealLongitude(370, 24.2), 345.8, 1e-9);
  const d = new Date(Date.UTC(2026, 3, 14));
  near(ayanamshaOf("lahiri", d), 24.22, 0.01);
  // True Chitra keeps Spica at sidereal 180°, within a minute of arc of Lahiri today.
  near(ayanamshaOf("true_citra", d), ayanamshaOf("lahiri", d), 0.03);
  const all = AYANAMSHA_MODES.map((m) => ayanamshaOf(m, d));
  assert.ok(Math.max(...all) - Math.min(...all) < 1.6);
  near(sunSidereal(d), wrap360(sunLongitude(d) - ayanamshaOf("lahiri", d)), 1e-9);
  // The ayanamsha grows about 50.3″ a year (Lahiri is a fixed point among the stars).
  const later = new Date(Date.UTC(2126, 3, 14));
  near(ayanamshaOf("lahiri", later) - ayanamshaOf("lahiri", d), 1.40, 0.01);
});

test("solar longitude: the 2026 March equinox, and the years measured from it", () => {
  const eq = new Date(Date.UTC(2026, 2, 20, 14, 46));
  near(wrap360(sunLongitude(eq) + 180) - 180, 0, 0.01);
  // One year's own return differs from the mean by minutes (nutation, perturbations); the mean gap still shows.
  const trop = (measuredYear(eq, "tropical").getTime() - eq.getTime()) / 86400000;
  const sid = (measuredYear(eq, "sidereal").getTime() - eq.getTime()) / 86400000;
  near(trop, tropicalYearDays(), 0.005, "tropical return");
  near(sid, SIDEREAL_YEAR_DAYS, 0.005, "sidereal return");
  near((sid - trop) * 1440, 20.4, 0.6, "gap in that year");
});

test("sankranti: Surya Siddhanta Mesha sankranti 2026 at 12:04 Nepal time opens BS 2083", () => {
  const mesha = nextSankranti(new Date(Date.UTC(2026, 2, 1)), 0);
  // The printed patro: Baisakh 1, 2083 — Mesha sankranti 12:04 NPT (06:19 UTC).
  near(mesha.getTime(), Date.UTC(2026, 3, 14, 6, 19), 2 * 60000);
  near(wrap360(suryaSunLongitude(mesha) + 180) - 180, 0, 1e-5);
  const bs = adToBS(nepalCivilDay(mesha.getTime()));
  assert.deepEqual([bs.year, bs.month, bs.day], [2083, 1, 1]);
  assert.equal(previousSankranti(new Date(Date.UTC(2026, 11, 9)), 0).getTime(), mesha.getTime());
  const all = sankrantisFrom(mesha);
  assert.equal(all.length, 12);
  all.forEach((t, k) => near(wrap360(suryaSunLongitude(t) - k * 30 + 180) - 180, 0, 1e-5, `sign ${k}`));
  // Every BS month opens within a day of its sankranti.
  all.forEach((t, k) => {
    const b = adToBS(nepalCivilDay(t.getTime()));
    assert.ok(b.month === k + 1 && b.day <= 2 || b.month === k && b.day >= 29, `month ${k + 1}: ${b.year}-${b.month}-${b.day}`);
  });
  // The modern (Lahiri) ingress is a few hours apart from the text's.
  const lahiri = nextSankranti(new Date(Date.UTC(2026, 2, 1)), 0, "lahiri");
  near(wrap360(sunSidereal(lahiri) + 180) - 180, 0, 1e-5);
  assert.ok(Math.abs(lahiri.getTime() - mesha.getTime()) < 12 * 3600000);
  const tithi = suryaTithi(mesha);
  assert.ok(tithi >= 1 && tithi <= 30);
});
