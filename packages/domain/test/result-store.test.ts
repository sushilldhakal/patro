// Answers the device already worked out come back from the result store, without loading the sky.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Sky, type SkyIo } from "../src/astronomy/sky";
import { makeLocalCalendar, type ResultStore } from "../src/festivals/local-calendar";

const root = new URL("../../../", import.meta.url);
const io: SkyIo = {
  bundled: async (n) => new Uint8Array(readFileSync(new URL(`packages/domain/sky-data/${n}.bin`, root))),
  readCache: async () => null,
  writeCache: async () => {},
  fetchBytes: async () => {
    throw new Error("offline");
  },
};

test("a month is worked out once per place and calculation, then read from the store", async () => {
  const kept = new Map<string, string>();
  const results: ResultStore = { get: async (k) => kept.get(k) ?? null, put: async (k, v) => void kept.set(k, v) };
  let skyLoads = 0;
  const make = () =>
    makeLocalCalendar({
      results,
      loadSky: async (system) => {
        skyLoads += 1;
        const sky = new Sky(system, io);
        await sky.open();
        return sky;
      },
      system: () => ({ system: "surya", ayanamsha: "lahiri" }),
      enabled: () => true,
    });
  const q = { year: 2083, month: 8, era: "bs" };
  const first = await make().month(q);
  assert.ok(first);
  assert.equal(kept.size, 1);
  const loadsAfterFirst = skyLoads;
  const again = await make().month(q); // a new session: the in-memory memo is empty
  assert.deepEqual(again, first);
  assert.equal(skyLoads, loadsAfterFirst, "the sky was not loaded for a stored answer");
  await make().month(q, { lat: 28.27, lon: 83.97, timezone: "Asia/Kathmandu" });
  assert.equal(kept.size, 2, "another place is its own entry");
  await make().day({ today: true, era: "bs" });
  assert.equal(kept.size, 2, "a request for today is never stored");
});
