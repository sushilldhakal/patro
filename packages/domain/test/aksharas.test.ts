import assert from "node:assert/strict";
import { test } from "node:test";
import { splitAksharas } from "../src/yantra/aksharas.ts";

test("conjuncts, vowel signs and anusvara stay with their syllable", () => {
  assert.deepEqual(splitAksharas("ॐ श्रीं महालक्ष्म्यै नमः"), ["ॐ", null, "श्रीं", null, "म", "हा", "ल", "क्ष्म्यै", null, "न", "मः"]);
  assert.deepEqual(splitAksharas("प्रसीद स्वाहा"), ["प्र", "सी", "द", null, "स्वा", "हा"]);
});
