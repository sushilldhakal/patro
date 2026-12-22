// Owner ruling 2026-12-22: Surya readers keep the text's sidereal Sun, but the ayana (and the real-sky
// seasons) follow the Drik solstice, not the text's ayana-chalana.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Sky, type SkyIo } from "../src/astronomy/sky";
import { tropicalSeasons } from "../src/panchanga/engine/seasons";

const root = new URL("../../../", import.meta.url);
const io: SkyIo = { bundled: async (n) => new Uint8Array(readFileSync(new URL(`packages/domain/sky-data/${n}.bin`, root))), readCache: async () => null, writeCache: async () => {}, fetchBytes: async () => { throw new Error("bundled"); } };
const place = { latitude: 27.7, timeZone: "Asia/Kathmandu" };

test("a Surya reader's Uttarayana is the Drik December solstice; the Vedic crossing stays Surya's", async () => {
  const [surya, drik] = [new Sky("surya", io), new Sky("drik", io)];
  await Promise.all([surya.open(), drik.open()]);
  const s = tropicalSeasons(surya, place, 2461390.5).ayanas.find((a) => a.name === "Uttarayana")!;
  const d = tropicalSeasons(drik, place, 2461390.5).ayanas.find((a) => a.name === "Uttarayana")!;
  const secs = (iso: string) => Date.parse(iso) / 1000;
  // 2026 December solstice: 21 Dec 20:50 UTC.
  assert.ok(Math.abs(secs(s.start_instant_utc) - Date.UTC(2026, 11, 21, 20, 50) / 1000) < 600, s.start_instant_utc);
  assert.ok(Math.abs(secs(s.start_instant_utc) - secs(d.start_instant_utc)) < 60);
  assert.ok(Math.abs(secs(s.vedic.start_instant_utc) - secs(d.vedic.start_instant_utc)) > 3600, "the sidereal crossing is still the text's");
});
