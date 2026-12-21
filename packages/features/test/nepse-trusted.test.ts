import { test } from "node:test";
import assert from "node:assert/strict";
import type { NepseLive, NepseQuote } from "@vedic-patro/api-client";
import { nepseLiveTrusted } from "../src/home/nepse";

const quote = { symbol: "NABIL", name: null, ltp: 510, change: 5, percent: 1, open: 505, high: 512, low: 500, prev_close: 505, volume: 20, turnover: 1000 } as NepseQuote;
const read = 1_800_000_000;
const live = (partial: Partial<NepseLive>): NepseLive => ({
  as_of: null, date: null, fetched_at: read, market_open: true, turnover: 0, volume: 0, transactions: 0, scrips: 1, stocks: [quote], ...partial,
});
const at = (secondsAfterRead: number) => (read + secondsAfterRead) * 1000;

test("fresh prices are shown", () => {
  assert.equal(nepseLiveTrusted(live({}), at(60)), true);
});

test("the server's stale flag hides every price", () => {
  assert.equal(nepseLiveTrusted(live({ stale: true }), at(10)), false);
});

test("no scrips means nothing to show", () => {
  assert.equal(nepseLiveTrusted(live({ stocks: [] }), at(10)), false);
});

test("a read four minutes old is hidden while trading", () => {
  assert.equal(nepseLiveTrusted(live({}), at(240)), false);
});

test("a closed market keeps its last close until the next session", () => {
  const friday = Date.parse("2026-12-04T09:30:00Z") / 1000; // 15:15 NPT, after the close
  const closed = live({ market_open: false, fetched_at: friday });
  assert.equal(nepseLiveTrusted(closed, Date.parse("2026-12-06T06:00:00Z")), true, "Sunday shows Friday's close");
  assert.equal(nepseLiveTrusted(closed, Date.parse("2026-12-07T04:00:00Z")), true, "Monday before the open");
  assert.equal(nepseLiveTrusted(closed, Date.parse("2026-12-07T05:30:00Z")), false, "Monday 11:15 with no new read");
});
