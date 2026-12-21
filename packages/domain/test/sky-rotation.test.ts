import { test } from "node:test";
import assert from "node:assert/strict";
import { greenwichSiderealDeg } from "../src/learn/celestial-sphere";
import {
  DAILY_STAR_GAIN_SECONDS,
  SIDEREAL_RATE_DEG_PER_HOUR,
  bodyAt,
  bodySpeed,
  bodyTrail,
  constellationSpans,
  culminations,
  hoursAbove,
  nearestRetrograde,
  nextTransit,
  altAzAt,
  orbitPlane,
  skyTurnDeg,
  starClass,
  type SkyBody,
} from "../src/learn/sky-rotation";

const near = (a: number, b: number, tol: number, msg = "") => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} vs ${b}`);
const nearAngle = (a: number, b: number, tol: number, msg = "") => near(((a - b + 540) % 360) - 180, 0, tol, msg);

test("the sky turns 15.041° per mean solar hour, 360° in one sidereal day", () => {
  near(SIDEREAL_RATE_DEG_PER_HOUR, 15.0411, 1e-4);
  near(skyTurnDeg(0, 86164.0905 * 1000), 360, 1e-3);
  near(skyTurnDeg(0, 3600000), 15.0411, 1e-4);
  // …and that is exactly how fast Greenwich sidereal time runs.
  const t0 = Date.UTC(2026, 0, 1);
  near(((greenwichSiderealDeg(new Date(t0 + 3600000)) - greenwichSiderealDeg(new Date(t0)) + 360) % 360), skyTurnDeg(0, 3600000), 1e-6);
});

test("a star crosses the meridian 3 min 56 s earlier each solar day", () => {
  near(DAILY_STAR_GAIN_SECONDS, 235.9, 0.1);
  const from = new Date(Date.UTC(2026, 11, 9));
  const a = nextTransit(from, 101.287, 85.324); // Sirius from Kathmandu
  const b = nextTransit(new Date(a.getTime() + 3600000), 101.287, 85.324);
  near((b.getTime() - a.getTime()) / 1000, 86164.09, 0.5);
  near(altAzAt(a, 101.287, -16.716, 27.717, 85.324).az, 180, 1e-4);
});

test("star classes, culminations and time above the horizon follow the latitude", () => {
  assert.equal(starClass(89, 27.7), "circumpolar");
  assert.equal(starClass(70, 27.7), "circumpolar");
  assert.equal(starClass(60, 27.7), "risesSets");
  assert.equal(starClass(-70, 27.7), "neverRises");
  assert.equal(starClass(-70, -33.9), "circumpolar");
  assert.equal(starClass(70, -33.9), "neverRises");
  assert.equal(starClass(45, 0), "risesSets");
  assert.equal(starClass(-1, 90), "neverRises");
  assert.deepEqual(culminations(20, 27.7), { max: 90 - 7.7, min: 47.7 - 90 });
  near(hoursAbove(0, 40), 12, 1e-9);
  assert.equal(hoursAbove(80, 27.7), 24);
  assert.equal(hoursAbove(-80, 27.7), 0);
});

// Swiss Ephemeris (Moshier), geocentric apparent, ecliptic of date, 0h UT.
const SWISS: [Date, Record<SkyBody, [number, number]>][] = [
  [new Date(Date.UTC(1990, 2, 15)), { sun: [354.142, 0], moon: [213.782, -5.047], mercury: [350.264, -1.812], venus: [308.71, 3.281], mars: [302.471, -0.949], jupiter: [91.35, 0.046], saturn: [293.298, 0.218] }],
  [new Date(Date.UTC(2010, 6, 1)), { sun: [99.079, 0], moon: [329.428, 3.902], mercury: [102.123, 1.498], venus: [139.25, 1.796], mars: [162.937, 0.902], jupiter: [2.59, -1.283], saturn: [178.647, 2.319] }],
  [new Date(Date.UTC(2026, 11, 9)), { sun: [256.91, 0], moon: [256.515, -4.611], mercury: [244.015, 0.594], venus: [213.183, 2.347], mars: [154.704, 2.537], jupiter: [146.998, 0.835], saturn: [7.935, -2.554] }],
  [new Date(Date.UTC(2045, 0, 20)), { sun: [300.324, 0], moon: [319.936, -1.088], mercury: [290.384, -1.497], venus: [286.235, -0.259], mars: [323.516, -1.077], jupiter: [314.809, -0.654], saturn: [248.953, 1.785] }],
];

test("Sun, Moon and planets agree with the Swiss Ephemeris", () => {
  for (const [date, row] of SWISS) {
    for (const key of Object.keys(row) as SkyBody[]) {
      const p = bodyAt(key, date);
      const [lon, lat] = row[key];
      nearAngle(p.lon, lon, 0.3, `${key} lon ${date.toISOString()}`);
      near(p.lat, lat, 0.5, `${key} lat ${date.toISOString()}`);
    }
  }
});

test("retrograde: Saturn is going backwards on 2026-12-09 and the trail marks it", () => {
  const date = new Date(Date.UTC(2026, 11, 9));
  assert.ok(bodySpeed("saturn", date) < 0.01);
  const mid = nearestRetrograde("mars", date);
  assert.ok(bodySpeed("mars", mid) < 0, "Mars retrograde found");
  const trail = bodyTrail("mars", mid, 60, 120);
  assert.ok(trail.some((p) => p.retrograde) && trail.some((p) => !p.retrograde));
  assert.ok(bodyTrail("moon", date, 14).every((p) => !p.retrograde));
});

test("orbital planes and constellation spans", () => {
  const date = new Date(Date.UTC(2026, 11, 9));
  assert.equal(orbitPlane("moon", date).incl, 5.145);
  near(orbitPlane("mercury", date).incl, 7.005, 1e-3);
  const spans = constellationSpans(date);
  assert.equal(spans.length, 13);
  const width = (s: { from: number; to: number }) => (s.to - s.from + 360) % 360;
  near(spans.reduce((a, s) => a + width(s), 0), 360, 1e-9);
  assert.ok(width(spans.find((s) => s.key === "Scorpius")!) < 8);
  assert.ok(width(spans.find((s) => s.key === "Virgo")!) > 40);
});
