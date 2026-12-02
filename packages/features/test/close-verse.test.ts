import { test } from "node:test";
import assert from "node:assert/strict";
import { closeVerse } from "../src/documents/reader-rows";

test("every verse ends on a double danda", () => {
  assert.equal(closeVerse("सर्वदा"), "सर्वदा ।।");
  assert.equal(closeVerse("सर्वदा।\n"), "सर्वदा।।");
  assert.equal(closeVerse("नमः ॥ १२ ॥"), "नमः ॥ १२ ॥");
  assert.equal(closeVerse("नमः ।।"), "नमः ।।");
  assert.equal(closeVerse(""), "");
  assert.equal(closeVerse("महाबलः ।। ६.५४.१ ।।।।"), "महाबलः ।। ६.५४.१ ।।");
  assert.equal(closeVerse("महीरुःआः ॥६-२३-४॥।।"), "महीरुःआः ॥६-२३-४॥");
});
