import { test } from "node:test";
import assert from "node:assert/strict";
import { checkResponse } from "../src/response-shape.ts";
import { ApiError } from "../src/http.ts";

test("a reply with the lists pages loop over passes through unchanged", () => {
  const body = { days: [], bs_year: 2082 };
  assert.equal(checkResponse("/nepal/patro/2082/1?cv=3", body), body);
  assert.deepEqual(checkResponse("/unknown/route", [1, 2]), [1, 2]);
});

test("null, text or a missing list fails as an ApiError, not a render crash", () => {
  assert.throws(() => checkResponse("/nepal/patro/2082/1", null), ApiError);
  assert.throws(() => checkResponse("/anything", "<html>"), ApiError);
  assert.throws(() => checkResponse("/nepal/patro/2082/1", { days: null }), /days is not a list/);
  assert.throws(() => checkResponse("/news/feed?x=1", { stories: [] }), /top_stories/);
  assert.throws(() => checkResponse("/nepal/gochar/2026-12-06?era=ad", { gochar: [] }), /gochar is not an object/);
});
