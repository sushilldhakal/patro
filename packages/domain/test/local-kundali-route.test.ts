// The kundali route through the device's calendar: the page always names an ayanamsha, and under the
// Surya Siddhanta that must not swap in the Drik sky (the server ignores ayanamsha= there too).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Sky, type SkyIo } from "../src/astronomy/sky";
import { makeLocalCalendar } from "../src/festivals/local-calendar";
import { vimshottari } from "../src/jyotish/kundali/engine";

const io: SkyIo = {
  bundled: async (name) => new Uint8Array(readFileSync(new URL(`../sky-data/${name}.bin`, import.meta.url))),
  readCache: async () => null,
  writeCache: async () => {},
  fetchBytes: async () => {
    throw new Error("bundled");
  },
};
const skies = new Map<string, Promise<Sky>>();
const loadSky = (system: "surya" | "drik") => {
  if (!skies.has(system)) skies.set(system, (async () => { const s = new Sky(system, io); await s.open(); return s; })());
  return skies.get(system)!;
};
const moment = { year: 2000, month: 1, day: 1, clock: "12:00", era: "ad" };
const where = { city_id: 1283240 };
const ask = (system: "surya" | "drik", ayanamsha?: string) =>
  makeLocalCalendar({ loadSky, system: () => ({ system, ayanamsha: "lahiri" }), enabled: () => true }).kundali({ route: "vimshottari", moment, ayanamsha }, where);

test("a Surya Siddhanta kundali that names an ayanamsha is still the Surya Siddhanta's", async () => {
  const named = await ask("surya", "lahiri");
  const plain = await ask("surya");
  const drik = await ask("drik", "lahiri");
  assert.ok(named && plain && drik);
  assert.equal(JSON.stringify(named), JSON.stringify(plain));
  assert.notEqual(JSON.stringify(named), JSON.stringify(drik), "the SS/Drik toggle changes the chart");
  // And it is what the Surya engine gives directly (the engine the server goldens check).
  const sky = await loadSky("surya");
  const place = { latitude: 27.70169, longitude: 85.3206, timeZone: "Asia/Kathmandu", name: "Kathmandu", cityId: 1283240 };
  const { momentJd } = await import("../src/jyotish/kundali/engine");
  const direct = vimshottari(sky, momentJd(moment, place.timeZone)!, place, 1, {});
  assert.deepEqual((named as { sequence: unknown }).sequence, (direct as { sequence: unknown }).sequence);
});

test("milan under the Surya Siddhanta ignores a named ayanamsha too", async () => {
  const person = { moment, lat: 27.7, lon: 85.32, timezone: "Asia/Kathmandu" };
  const girl = { ...person, moment: { ...moment, year: 2001, month: 6 } };
  const make = (system: "surya" | "drik", ayanamsha?: string) =>
    makeLocalCalendar({ loadSky, system: () => ({ system, ayanamsha: "lahiri" }), enabled: () => true }).kundali({ route: "milan", boy: person, girl, ayanamsha }, undefined);
  const named = await make("surya", "lahiri");
  const plain = await make("surya");
  assert.ok(named && plain);
  assert.equal(JSON.stringify(named), JSON.stringify(plain));
});
