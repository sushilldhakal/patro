import { test } from "node:test";
import assert from "node:assert/strict";
import { readerAllows } from "../src/links/reader-hosts";

test("the reader shows only listed https sites", () => {
  assert.equal(readerAllows("https://www.onlinekhabar.com/2026/12/1"), true);
  assert.equal(readerAllows("https://english.onlinekhabar.com/x"), true);
  assert.equal(readerAllows("https://kathmandupost.com/"), true);
  assert.equal(readerAllows("http://kathmandupost.com/"), false, "https only");
  assert.equal(readerAllows("https://evil.example/"), false);
  assert.equal(readerAllows("https://kathmandupost.com.evil.example/"), false);
  assert.equal(readerAllows("https://evilkathmandupost.com/"), false);
  assert.equal(readerAllows("https://kathmandupost.com@evil.example/"), false);
  assert.equal(readerAllows("https://user:pw@kathmandupost.com/"), false);
  assert.equal(readerAllows("https://kathmandupost.com:8443/"), false);
  assert.equal(readerAllows("intent://x#Intent;end"), false);
  assert.equal(readerAllows("vedicpatro://reset-password?t=1"), false);
  assert.equal(readerAllows("javascript:alert(1)"), false);
  assert.equal(readerAllows("not a url"), false);
});
