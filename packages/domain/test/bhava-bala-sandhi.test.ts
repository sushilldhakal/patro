// Bhava Bala's special addition counts a graha that stands inside the bhava (between its sandhis,
// madhya ± 15°), not one that merely shares the madhya's sign. Lagna 28° Mesha.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bhavaBala } from "../src/jyotish/kundali/detail-engine";

// sun, moon, mars, mercury, jupiter, venus, saturn, rahu, ketu
const lons = (jupiter: number) => [2, 200, 150, 160, jupiter, 250, 300, 100, 280];
const sb = { planets: [] } as never;

test("Jupiter at 12° Vrishabha is inside bhava 1 (13°–43° is 28° ± 15°), at 14° it is past the sandhi", () => {
  const inside = bhavaBala(28, lons(42), sb).houses[0]!.specialAddition;
  const past = bhavaBala(28, lons(44), sb).houses[0]!.specialAddition;
  // Inside: Jupiter's full 60; past the sandhi: only its drishti on the madhya (less than 60).
  assert.ok(inside >= 60);
  assert.ok(inside - past > 0);
});

test("a graha in the madhya's sign but behind its sandhi gets no +60", () => {
  // Bhava 1 madhya 28° Mesha; Jupiter at 5° Mesha is in Mesha but in bhava 12 (343°–13°).
  const inSignOnly = bhavaBala(28, lons(5), sb).houses[0]!;
  const inside = bhavaBala(28, lons(20), sb).houses[0]!;
  assert.ok(inside.specialAddition - inSignOnly.specialAddition > 0);
  assert.ok(inside.specialAddition >= 60);
});
