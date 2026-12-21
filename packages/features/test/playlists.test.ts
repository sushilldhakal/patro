import { test } from "node:test";
import assert from "node:assert/strict";
import type { Shloka } from "@vedic-patro/api-client";
import { playlistItemFromRoute, playlistItemPath, sameItem } from "../src/documents/playlists";
import { verseAtTime } from "../src/documents/use-full-player";

test("a document page becomes a playlist item and back", () => {
  const item = playlistItemFromRoute("/documents/gita/2", "Gita 2", "2.47");
  assert.deepEqual(item, { slug: "gita", chapter: 2, verse: "2.47", title: "Gita 2" });
  assert.equal(playlistItemPath(item!), "/documents/gita/2");
  assert.deepEqual(playlistItemFromRoute("/documents/isha", "Isha"), { slug: "isha", title: "Isha" });
  assert.equal(playlistItemFromRoute("/panchanga", "x"), null);
  assert.ok(sameItem(item!, { ...item!, title: "other name" }));
  assert.ok(!sameItem(item!, { ...item!, verse: undefined }));
});

test("a whole-chapter recording is on the last verse that has started", () => {
  const s = (id: number, start: number | null) => ({ id, full_audio_start: start }) as Shloka;
  const verses = [s(1, 0), s(2, null), s(3, 12.5), s(4, 30)];
  assert.equal(verseAtTime(verses, 0)?.id, 1);
  assert.equal(verseAtTime(verses, 20)?.id, 3);
  assert.equal(verseAtTime(verses, 99)?.id, 4);
  assert.equal(verseAtTime([s(1, 5)], 1), null);
});
