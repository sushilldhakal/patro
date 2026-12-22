// The shared-month flow of the local calendar: ask the store, make the month on a miss and offer it,
// reuse a stored one, never offer after an error, and keep the caller's own location and language.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { Sky, type SkyIo } from "../src/astronomy/sky";
import { makeLocalCalendar, type SharedMonthStore } from "../src/festivals/local-calendar";

const io: SkyIo = {
  bundled: async (name) => new Uint8Array(readFileSync(new URL(`../sky-data/${name}.bin`, import.meta.url))),
  readCache: async () => null,
  writeCache: async () => {},
  fetchBytes: async () => {
    throw new Error("the bundled years need no server");
  },
};
const skies = new Map<string, Sky>();
const loadSky = async (system: "surya" | "drik") => {
  let s = skies.get(system);
  if (!s) {
    s = new Sky(system, io);
    await s.open();
    skies.set(system, s);
  }
  return s;
};
const calc = (ayanamsha: "lahiri" | "kp") => () => ({ system: "drik" as const, ayanamsha });

test("a miss computes the month, offers it without the caller's location, and the next call is free", async () => {
  const puts: { key: string; body: string }[] = [];
  const shared: SharedMonthStore = { get: async () => "miss", put: (key, body) => void puts.push({ key, body }) };
  const local = makeLocalCalendar({ loadSky, system: () => ({ system: "surya", ayanamsha: "lahiri" }), enabled: () => true, shared });
  const a = await local.month({ year: 2083, month: 8, era: "bs", language: "en" }, { city_id: 1283240 });
  assert.ok(a);
  assert.equal(puts.length, 1);
  assert.match(puts[0].key, /^surya\.2083\.8\.n2770\.e8532\.x0\.Asia_Kathmandu\.m4$/);
  const sent = JSON.parse(puts[0].body);
  assert.equal("location" in sent, false);
  assert.equal("language" in sent, false);
  assert.equal(sent.calendar.length, 29);
  assert.equal((a.location as { city_id: number }).city_id, 1283240);
  assert.equal(a.language, "en");
  // The same month for a GPS caller at the same place: from memory, with its own location echo.
  const b = await local.month({ year: 2083, month: 8, era: "bs", language: "ne" }, { lat: 27.7012, lon: 85.3198, timezone: "Asia/Kathmandu" });
  assert.ok(b);
  assert.equal(puts.length, 1, "nothing computed or offered again");
  assert.equal((b.location as { city_id?: number }).city_id, undefined);
  assert.deepEqual(b.calendar, a.calendar);
});

test("a stored month is used as it is", async () => {
  const stored = { year_bs: 2083, month_bs: 9, month_length: 2, calendar: [{ day: 1 }, { day: 2 }], grid_mode: "full_panchanga" };
  let asked = "";
  const shared: SharedMonthStore = { get: async (key) => ((asked = key), stored), put: () => assert.fail("nothing to offer") };
  const local = makeLocalCalendar({ loadSky, system: () => ({ system: "surya", ayanamsha: "lahiri" }), enabled: () => true, shared });
  const got = await local.month({ year: 2083, month: 9, era: "bs" }, { lat: 40.71, lon: -74.01, timezone: "America/New_York" });
  assert.ok(got);
  assert.match(asked, /^surya\.2083\.9\.n4071\.w7401\.x0\.America_New_York\.m4$/);
  assert.equal((got.calendar as unknown[]).length, 2);
});

test("an unreachable store offers nothing, and each ayanamsha has its own key", async () => {
  const keys: string[] = [];
  const shared: SharedMonthStore = { get: async (key) => (keys.push(key), "error"), put: () => assert.fail("never after an error") };
  const kp = makeLocalCalendar({ loadSky, system: calc("kp"), enabled: () => true, shared });
  const got = await kp.month({ year: 2083, month: 8, era: "bs" }, { city_id: 1283240 });
  assert.ok(got);
  assert.match(keys[0], /^drik-kp\./);
  assert.notEqual(keys[0], "drik-lahiri.2083.8.n2770.e8532.x0");
});

test("one place under two clocks keeps two months", async () => {
  const keys: string[] = [];
  const shared: SharedMonthStore = { get: async (key) => (keys.push(key), "error"), put: () => {} };
  const local = makeLocalCalendar({ loadSky, system: () => ({ system: "surya", ayanamsha: "lahiri" }), enabled: () => true, shared });
  // Biratnagar and Jogbani share a 0.01-degree cell but not a clock.
  await local.month({ year: 2083, month: 8, era: "bs" }, { lat: 26.45, lon: 87.27, timezone: "Asia/Kathmandu" });
  await local.month({ year: 2083, month: 8, era: "bs" }, { lat: 26.45, lon: 87.27, timezone: "Asia/Kolkata" });
  assert.equal(keys.length, 2);
  assert.notEqual(keys[0], keys[1]);
});

test("local-first: the device's month is the shared-month payload for the same key, and the store is not waited on", async () => {
  const q = { year: 2083, month: 10, era: "bs", language: "en" } as const;
  const where = { city_id: 1282898 };
  // Device A has no local-first: on a miss it computes and offers the shareable month.
  const puts: { key: string; body: string }[] = [];
  const offering = makeLocalCalendar({ loadSky, system: calc("lahiri"), enabled: () => true, shared: { get: async () => "miss", put: (key, body) => void puts.push({ key, body }) } });
  const fromA = await offering.month(q, where);
  assert.ok(fromA);
  assert.equal(puts.length, 1);
  const { location: _l, language: _g, ...sharedPart } = fromA;
  assert.deepEqual(JSON.parse(puts[0].body), JSON.parse(JSON.stringify(sharedPart)), "what is offered is the month minus the caller echo");

  // Device B, local-first, with a store that never answers: it still returns, from its own sky.
  let asked = 0;
  const never: SharedMonthStore = { get: () => ((asked += 1), new Promise(() => {})), put: () => assert.fail("no miss was seen") };
  const q2 = { ...q, month: 11 } as const;
  const fromB = await makeLocalCalendar({ loadSky, system: calc("lahiri"), enabled: () => true, shared: never, localFirst: () => true }).month(q2, where);
  assert.ok(fromB);
  // The same month from a store that holds it (as a non-local-first device would get it) is byte-identical.
  const { location: _l2, language: _g2, ...bShared } = fromB;
  const body = JSON.stringify(bShared);
  const viaStore = await makeLocalCalendar({ loadSky, system: calc("kp"), enabled: () => true, shared: { get: async () => JSON.parse(body), put: () => {} } }).month(q2, where);
  assert.ok(viaStore);
  assert.equal(JSON.stringify(viaStore), JSON.stringify(fromB));
  assert.equal(asked, 1, "asked once, in the background, to offer on a miss");
});

test("local-first falls back to the store when the device gives nothing", async () => {
  const stored = { year_bs: 2083, month_bs: 12, month_length: 1, calendar: [{ day: 1 }], grid_mode: "full_panchanga" };
  const local = makeLocalCalendar({
    loadSky: async () => ({ withAyanamsha() { return this; } }) as never,
    system: () => ({ system: "surya", ayanamsha: "lahiri" }),
    enabled: () => true,
    shared: { get: async () => stored, put: () => assert.fail("nothing to offer") },
    localFirst: () => true,
  });
  const got = await local.month({ year: 2083, month: 12, era: "bs" }, { lat: 51.5, lon: -0.12, timezone: "Europe/London" });
  assert.ok(got);
  assert.equal((got.calendar as unknown[]).length, 1);
});
