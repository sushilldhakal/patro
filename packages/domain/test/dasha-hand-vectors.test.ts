// Hand-computed Vimshottari vectors (BPHS ch. 46/51), birth 2000-01-01 00:00 UTC, and the expand
// route laying a birth-truncated period over its full length.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dashaExpand, dashaFullYears, vimshottariPayload } from "../src/jyotish/kundali/vimshottari-engine";

const BIRTH_US = Date.UTC(2000, 0, 1) * 1000;

function runningAntar(moon: number) {
  const v = vimshottariPayload(moon, BIRTH_US, 1);
  const first = v.sequence[0]!;
  const fullYears = dashaFullYears("vimshottari", first.lord);
  const kids = dashaExpand({ lord: first.lord, start: first.start, end: first.end, fullYears })!;
  return { lord: first.lord, balance: v.balance_years, antar: kids.children[0]!, count: kids.children.length };
}

test("Moon 3°20′: Ketu, 5.25 years left, running Ketu–Sun until 2000-03-04", () => {
  const r = runningAntar(3 + 20 / 60);
  assert.equal(r.lord, "ketu");
  assert.ok(Math.abs(r.balance - 5.25) < 1e-9);
  assert.equal(r.antar.lord, "sun");
  assert.equal(r.antar.end.slice(0, 10), "2000-03-04");
  assert.equal(r.count, 7, "Sun to Mercury: the antardashas still to come");
});

test("Moon 103°20′: Shani, 4.75 years left, running Shani–Rahu until 2002-03-20", () => {
  const r = runningAntar(103 + 20 / 60);
  assert.equal(r.lord, "saturn");
  assert.ok(Math.abs(r.balance - 4.75) < 1e-9);
  assert.equal(r.antar.lord, "rahu");
  assert.equal(r.antar.end.slice(0, 10), "2002-03-20");
});

test("without a full length the visible span is the whole period (nine children from its own lord)", () => {
  const kids = dashaExpand({ lord: "ketu", start: "2000-01-01T00:00:00+00:00", end: "2005-04-01T13:30:00+00:00" })!;
  assert.equal(kids.children.length, 9);
  assert.equal(kids.children[0]!.lord, "ketu");
});

test("a child's full length is its share of the parent's", () => {
  assert.equal(dashaFullYears("vimshottari", "saturn"), 19);
  assert.ok(Math.abs(dashaFullYears("vimshottari", "rahu", 19)! - 2.85) < 1e-12);
  assert.equal(dashaFullYears("tribhagi", "rahu"), undefined);
});
