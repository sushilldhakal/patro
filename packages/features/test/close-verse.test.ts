import { test } from "node:test";
import assert from "node:assert/strict";
import { closeVerse } from "../src/documents/reader-rows";

test("every verse ends on one double danda (U+0965)", () => {
  assert.equal(closeVerse("सर्वदा"), "सर्वदा \u0965");
  assert.equal(closeVerse("सर्वदा\u0964\n"), "सर्वदा\u0965");
  assert.equal(closeVerse("सर्वदा \u0964\u0964"), "सर्वदा \u0965");
  assert.equal(closeVerse("नमः \u0965 १२ \u0965"), "नमः \u0965 १२ \u0965");
  assert.equal(closeVerse("महाबलः \u0964\u0964 ६.५४.१ \u0964\u0964\u0964\u0964"), "महाबलः \u0964\u0964 ६.५४.१ \u0965");
  assert.equal(closeVerse("महीरुःआः \u0965६-२३-४\u0965\u0964\u0964"), "महीरुःआः \u0965६-२३-४\u0965");
  assert.equal(closeVerse(""), "");
});
