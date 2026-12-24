import assert from "node:assert/strict";
import { test } from "node:test";

import { isoToZoned } from "../src/calendar/event-time.ts";
import { dateTimeFormat } from "../src/calendar/zoned-time.ts";

test("one formatter per locale and options, and zoned times still right", () => {
  const a = dateTimeFormat("en-US", { timeZone: "Asia/Kathmandu", hour: "2-digit" });
  assert.equal(dateTimeFormat("en-US", { timeZone: "Asia/Kathmandu", hour: "2-digit" }), a);
  assert.notEqual(dateTimeFormat("en-US", { timeZone: "Australia/Melbourne", hour: "2-digit" }), a);
  assert.deepEqual(isoToZoned("2026-12-24T00:00:00Z", "Asia/Kathmandu"), { date: "2026-12-24", time: "05:45" });
  assert.deepEqual(isoToZoned("2026-12-24T00:00:00Z", "Australia/Melbourne"), { date: "2026-12-24", time: "11:00" });
});
