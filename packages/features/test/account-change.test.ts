import { test } from "node:test";
import assert from "node:assert/strict";
import { isAccountChange } from "../src/account/use-auth-session.ts";

test("cached account data is dropped on sign-out and account switch only", () => {
  assert.equal(isAccountChange(undefined, "a"), false, "a restored session keeps its cache");
  assert.equal(isAccountChange("a", "a"), false);
  assert.equal(isAccountChange(undefined, null), true, "nobody signed in: nothing cached may stay");
  assert.equal(isAccountChange("a", null), true);
  assert.equal(isAccountChange("a", "b"), true);
  assert.equal(isAccountChange(null, "b"), true);
});
