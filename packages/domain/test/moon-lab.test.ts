import { test } from "node:test";
import assert from "node:assert/strict";
import { ASTRO, SYNODIC_MONTH_DAYS, dayOfPhase, frameOrigin, labStateAt, toVisual, visualScale } from "../src/learn/moon-lab";

const near = (a: number, b: number, tol: number, msg?: string) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ""} ${a} vs ${b}`);

test("synodic month falls out of the two orbital rates", () => {
  near(SYNODIC_MONTH_DAYS, 29.53, 0.005);
});

test("phases come from the geometry", () => {
  const nm = labStateAt(0);
  assert.equal(nm.phase, "new");
  assert.ok(nm.illuminated < 0.01);
  const fq = labStateAt(SYNODIC_MONTH_DAYS / 4);
  assert.equal(fq.phase, "first_quarter");
  assert.ok(fq.waxing);
  near(fq.elongation, 90, 0.5);
  near(fq.illuminated, 0.5, 0.02);
  const full = labStateAt(SYNODIC_MONTH_DAYS / 2);
  assert.equal(full.phase, "full");
  assert.ok(full.illuminated > 0.99);
  const lq = labStateAt((3 * SYNODIC_MONTH_DAYS) / 4);
  assert.equal(lq.phase, "last_quarter");
  assert.ok(!lq.waxing);
  for (let k = 0; k < 8; k++) {
    const s = labStateAt(dayOfPhase(400, labStateAt(k * (SYNODIC_MONTH_DAYS / 8) + 1e-6).phase));
    assert.equal(s.phase, labStateAt(k * (SYNODIC_MONTH_DAYS / 8) + 1e-6).phase);
  }
});

test("Moon returns to the same star after a sidereal month, the Sun after a year", () => {
  near(labStateAt(ASTRO.siderealMonthDays).moonLon, labStateAt(0).moonLon, 0.2);
  near(labStateAt(ASTRO.siderealYearDays).sunLon % 360, labStateAt(0).sunLon, 0.01);
});

test("Moon stays within the orbit's inclination of the ecliptic", () => {
  let max = 0;
  for (let d = 0; d < 60; d += 0.25) max = Math.max(max, Math.abs(labStateAt(d).moonLat));
  near(max, ASTRO.moonInclinationDeg, 0.05);
});

test("geocentric frame is the same positions with the Earth as origin", () => {
  const s = labStateAt(123.4);
  const scale = visualScale();
  const geo = frameOrigin(s, 1);
  const e = toVisual(s, "earth", scale, geo);
  near(Math.hypot(e.x, e.y, e.z), 0, 1e-9, "earth at origin");
  const sunH = toVisual(s, "sun", scale, frameOrigin(s, 0));
  const earthH = toVisual(s, "earth", scale, frameOrigin(s, 0));
  const sunG = toVisual(s, "sun", scale, geo);
  near(sunG.x, sunH.x - earthH.x, 1e-9);
  near(sunG.y, sunH.y - earthH.y, 1e-9);
});

test("Moon keeps one face toward the Earth", () => {
  for (const d of [0, 5, 13, 22]) {
    const s = labStateAt(d);
    near(((s.moonSpin - s.moonLon + 360) % 360), 180, 1e-6);
  }
});

import { LAB_PAGES, labDayForTour, LAB_AYANAMSHA_DEG } from "../src/learn/lab-scenes";
import { PAGE_TOURS } from "../src/learn/page-tours";
import { moonPhaseAt } from "../src/learn/tour-kit";

test("every toured page is a lab page with steps that open on a real day", () => {
  for (const slug of [...Object.keys(PAGE_TOURS), "solar-system"]) {
    const page = LAB_PAGES[slug];
    assert.ok(page && page.steps.length > 0, slug);
    for (const st of page.steps) {
      assert.ok(Number.isFinite(st.startDay) && st.lines.length > 0, `${slug}/${st.id}`);
      for (const w of st.walks) assert.ok(Number.isFinite(w.toDay) && w.to >= w.from, `${slug}/${st.id} walk`);
    }
  }
});

test("a tour position maps to a lab day with the same Moon phase and nearly the same Sun", () => {
  for (const p of [0.1, 0.37, 0.8]) {
    const d = labDayForTour(p, true);
    const s = labStateAt(d);
    near(s.elongation / 360, moonPhaseAt(p), 0.01, "phase");
    const sid = ((s.sunLon - LAB_AYANAMSHA_DEG) % 360 + 360) % 360;
    const gap = Math.abs(((sid - 360 * p + 540) % 360) - 180);
    assert.ok(gap < 16, `sun ${sid} vs ${360 * p}`);
    const exact = labStateAt(labDayForTour(p, false));
    near(((exact.sunLon - LAB_AYANAMSHA_DEG - 360 * p) % 360 + 360) % 360 % 359.9, 0, 0.1, "sun exact");
  }
});
