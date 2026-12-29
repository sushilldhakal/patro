import assert from "node:assert/strict";
import { test } from "node:test";

import { DRIK_ANALYTIC_SPAN, drikAnalyticSource } from "../src/astronomy/drik-analytic";

test("the Drik series answers only inside the span it was fitted over", () => {
  const [first, last] = DRIK_ANALYTIC_SPAN;
  assert.ok(drikAnalyticSource.positionsAt(first, 2));
  assert.ok(drikAnalyticSource.positionsAt(last, 2));
  assert.equal(drikAnalyticSource.positionsAt(first - 1, 2), null);
  assert.equal(drikAnalyticSource.positionsAt(last + 1, 2), null);
  assert.equal(drikAnalyticSource.positionsAt(Number.NaN, 2), null);
});
