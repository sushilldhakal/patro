import { test } from "node:test";
import assert from "node:assert/strict";
import { obliquityAt, sunLongitude } from "../src/learn/celestial-sphere";
import {
  TROPICAL_YEAR_DAYS,
  apsides,
  dailyInsolation,
  dayLengthHours,
  hemisphereTowardSun,
  seasonEvents,
  seasonOf,
  solarDeclination,
  sunDistanceAU,
  sunTimes,
} from "../src/learn/seasons";

const near = (a: number, b: number, tol: number, msg = "") => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} vs ${b}`);

test("season events: longitude 0/90/180/270, declination 0 and ±23.44°, the right hemisphere leans to the Sun", () => {
  const ev = seasonEvents(2026);
  // Known 2026 instants (UTC): Mar 20 14:46, Jun 21 08:24, Sep 23 00:05, Dec 21 20:50.
  near(ev.march.getTime(), Date.UTC(2026, 2, 20, 14, 46), 10 * 60000, "march");
  near(ev.june.getTime(), Date.UTC(2026, 5, 21, 8, 24), 10 * 60000, "june");
  near(ev.september.getTime(), Date.UTC(2026, 8, 23, 0, 5), 10 * 60000, "september");
  near(ev.december.getTime(), Date.UTC(2026, 11, 21, 20, 50), 10 * 60000, "december");
  const decl = (d: Date) => solarDeclination(sunLongitude(d), obliquityAt(d));
  near(decl(ev.march), 0, 0.01);
  near(decl(ev.june), 23.436, 0.01);
  near(decl(ev.september), 0, 0.01);
  near(decl(ev.december), -23.436, 0.01);
  assert.equal(hemisphereTowardSun(90, 23.44), "north");
  assert.equal(hemisphereTowardSun(270, 23.44), "south");
  assert.equal(hemisphereTowardSun(0, 23.44), null);
  assert.equal(hemisphereTowardSun(90, 0), null, "no tilt, no leaning");
  assert.equal(seasonOf(100, "north"), "summer");
  assert.equal(seasonOf(100, "south"), "winter");
  assert.equal(seasonOf(10, "south"), "autumn");
});

test("the tropical year: equinox to equinox averages 365.2422 days", () => {
  const a = seasonEvents(2000).march.getTime();
  const b = seasonEvents(2040).march.getTime();
  near((b - a) / 86400000 / 40, TROPICAL_YEAR_DAYS, 0.0005);
});

test("perihelion is in early January, aphelion in early July (distance is not the cause of seasons)", () => {
  const { perihelion, aphelion } = apsides(2026);
  assert.equal(perihelion.getUTCMonth(), 0);
  assert.equal(aphelion.getUTCMonth(), 6);
  near(sunDistanceAU(perihelion), 0.9833, 0.0003);
  near(sunDistanceAU(aphelion), 1.0167, 0.0003);
});

// Swiss Ephemeris rise/set (upper limb, standard refraction), local hours after midnight.
const SWISS: [string, number, number, number, number, number, number | null, number | null][] = [
  ["kathmandu", 2026, 3, 20, 27.7172, 85.324, 6.13, 18.25],
  ["kathmandu", 2026, 6, 21, 27.7172, 85.324, 5.139, 19.044],
  ["kathmandu", 2026, 12, 21, 27.7172, 85.324, 6.829, 17.226],
  ["melbourne", 2026, 6, 21, -37.8136, 144.9631, 7.59, 17.14],
  ["melbourne", 2026, 12, 21, -37.8136, 144.9631, 4.901, 19.7],
  ["london", 2026, 6, 21, 51.5074, -0.1278, 3.712, 20.365],
  ["london", 2026, 12, 21, 51.5074, -0.1278, 8.056, 15.897],
  ["equator", 2026, 3, 20, 0, 0, 6.067, 18.181],
  ["arctic", 2026, 6, 21, 66.5634, 25, null, null],
  ["arctic", 2026, 12, 21, 66.5634, 25, 9.187, 11.413],
];
const TZ: Record<string, number> = { kathmandu: 345, melbourne: 600, london: 0, equator: 0, arctic: 0 };

test("sunrise and sunset agree with the Swiss Ephemeris within 2 minutes", () => {
  for (const [name, y, m, d, lat, lon, rise, set] of SWISS) {
    const tz = TZ[name]!;
    const midnight = Date.UTC(y, m - 1, d) - tz * 60000;
    const t = sunTimes(new Date(midnight + 6 * 3600000), lat, lon, tz);
    const hours = (x: Date | null) => (x ? (x.getTime() - midnight) / 3600000 : null);
    if (rise === null) {
      assert.equal(t.sunrise, null, `${name} ${m}/${d}`);
      assert.equal(t.polar, "midnightSun");
      continue;
    }
    near(hours(t.sunrise)!, rise, 2 / 60, `${name} ${m}/${d} rise`);
    near(hours(t.sunset)!, set!, 2 / 60, `${name} ${m}/${d} set`);
  }
});

test("day length: 24 h midnight Sun, 0 h polar night, a little over 12 h at the equinox", () => {
  assert.equal(dayLengthHours(80, 23.44), 24);
  assert.equal(dayLengthHours(80, -23.44), 0);
  const eq = dayLengthHours(0, 0);
  assert.ok(eq > 12.1 && eq < 12.15, `refraction and the Sun's disc add ~7 min: ${eq}`);
  near(dayLengthHours(40, 0, 0), 12, 1e-9);
});

test("daily insolation: the summer pole gets more than the equator at the June solstice; with no tilt it never changes", () => {
  assert.ok(dailyInsolation(90, 23.44) > dailyInsolation(0, 23.44));
  near(dailyInsolation(-90, 23.44), 0, 1e-9);
  near(dailyInsolation(0, 0), 1361 / Math.PI, 1e-6);
  near(dailyInsolation(45, 0), dailyInsolation(-45, 0), 1e-9);
});
