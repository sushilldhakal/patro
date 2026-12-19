import { test } from "node:test";
import assert from "node:assert/strict";
type Json = Record<string, unknown>;
import { readFileSync } from "node:fs";
import { Sky, type SkyIo } from "../src/astronomy/sky";
import { dayResponse } from "../src/panchanga/engine/day-response";
import { civilFromJdn } from "../src/astronomy/lunar-month";
import { diff } from "./golden-diff";
const root = new URL("../../../", import.meta.url);
const io: SkyIo = { bundled: async (n) => new Uint8Array(readFileSync(new URL(`packages/domain/sky-data/${n}.bin`, root))), readCache: async () => null, writeCache: async () => {}, fetchBytes: async () => { throw new Error("x"); } };
type Case = { path: string; status: number; body: string };
const cases: Case[] = ["http_golden_civil_day.json", "http_golden_identity.json", "http_golden_date_keys.json"].flatMap((f) => JSON.parse(readFileSync(new URL(`apps/rust/tests/fixtures/${f}`, root), "utf8")) as Case[]);
const PLACES: Record<string, { latitude: number; longitude: number; timeZone: string; name: string; cityId: number }> = {
  "1283240": { latitude: 27.7, longitude: 85.32, timeZone: "Asia/Kathmandu", name: "Kathmandu", cityId: 1283240 },
  "1282898": { latitude: 28.27, longitude: 83.97, timeZone: "Asia/Kathmandu", name: "Pokhara", cityId: 1282898 },
  "5128581": { latitude: 40.71, longitude: -74.01, timeZone: "America/New_York", name: "New York City", cityId: 5128581 },
};
test("days before 1582-10-15 made on the device match the server's", async () => {
  let checked = 0;
  const failures: string[] = [];
  const sky = new Sky("surya", io); await sky.open();
  for (const c of cases) {
    const m = /^\/v1\/panchanga\/(-?\d{1,4})-(\d\d)-(\d\d)\?(.*)$/.exec(c.path);
    if (!m || c.status !== 200) continue;
    const q = new URLSearchParams(m[4]);
    const city = q.get("city_id") ?? ""; const place = PLACES[city]; if (!place) continue;
    let era = q.get("era") ?? "ad"; let y = Number(m[1]);
    if (era === "bc") y = 1 - y;
    if (y >= 1583) continue;
    const want = JSON.parse(c.body);
    const jd = want.jd_ut ?? want.date_parts?.jd;
    const civ = civilFromJdn(Math.floor(jd + 0.5));
    const got = dayResponse(sky, { year: civ.year, month: civ.month, day: civ.day, ...place }, { era: q.get("era") ?? "ad", detail: q.get("detail") !== "false", slim: q.get("slim") === "true", language: q.get("language") ?? undefined, festivals: q.get("festivals") === "true" ? { surya: sky } : undefined, midnight: q.get("reference") === "midnight", civil: q.get("civil") === "true", surya: sky });
    // Nepal Sambat: the server prints a placeholder ("ने.सं. ० —") on this path; the device gives the real year.
    if (!got) continue;
    for (const o of [got as Json, want as Json]) delete ((o.detail as Json | undefined)?.display as Json | undefined)?.ns_ne;
    checked += 1;
    const err = diff("", got, want);
    if (err) failures.push(`${c.path}: ${err}`);
  }
  assert.ok(checked >= 8, `checked ${checked}`);
  assert.equal(failures.length, 0, failures.join("\n"));
});
