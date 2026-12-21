/** A place saved from a bad shared link (before links were checked) is not read again. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PANCHANGA_LOCATION, healStoredLocation } from "@vedic-patro/read-models/geography/panchanga-location";

test("a poisoned stored place falls back to the default; a good one is kept", () => {
  const good = { label: "Pokhara, NP", params: { lat: 28.21, lon: 83.99, timezone: "Asia/Kathmandu" } };
  assert.equal(healStoredLocation(good), good);
  for (const params of [
    { lat: 200, lon: 85, timezone: "Asia/Kathmandu" },
    { lat: 27.7, lon: Number.NaN },
    { lat: 27.7, lon: 85.3, timezone: "Mars/Olympus" },
    { city_id: -5 },
  ]) {
    assert.equal(healStoredLocation({ label: "x", params }), DEFAULT_PANCHANGA_LOCATION, JSON.stringify(params));
  }
  assert.equal(healStoredLocation({ label: "x".repeat(500), params: { city_id: 1 } }), DEFAULT_PANCHANGA_LOCATION);
});
