#!/usr/bin/env node
// Copies verse text (meanings, transliteration, commentary…) from documents_source/<slug>.json into
// documents.db in place, so verse ids stay as they are. Refuses a document whose verses no longer
// line up (count or Sanskrit changed): that one needs a full reseed of its slug.
//
//   node scripts/sync-document-text.mjs <documents.db> <documents_source dir> <slug>...
//   DRY_RUN=1 node scripts/sync-document-text.mjs …   # count only
//
// Back up first (`sqlite3 documents.db "VACUUM INTO 'backup.db'"`, or BACKUP=<path> here).
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

const [dbPath, sourceDir, ...slugs] = process.argv.slice(2);
if (!dbPath || !sourceDir || slugs.length === 0) {
  throw new Error("usage: sync-document-text.mjs <documents.db> <source dir> <slug>...");
}
const TEXT = ["meaning_ne", "meaning_en", "meaning_hi", "transliteration", "padapatha", "working_ne", "working_en", "commentary_ne", "commentary_en"];

const db = new DatabaseSync(dbPath);
if (process.env.BACKUP) db.exec(`VACUUM INTO '${process.env.BACKUP.replaceAll("'", "''")}'`);
const select = db.prepare(
  `SELECT id, sanskrit, commentaries, ${TEXT.join(", ")} FROM shlokas WHERE document_slug = ? ORDER BY global_order`,
);
const update = db.prepare(`UPDATE shlokas SET ${TEXT.map((c) => `${c} = ?`).join(", ")}, commentaries = ? WHERE id = ?`);

let failed = false;
let total = 0;
db.exec("BEGIN");
for (const slug of slugs) {
  const doc = JSON.parse(readFileSync(join(sourceDir, `${slug}.json`), "utf8"));
  const verses = (doc.chapters ?? []).flatMap((c) => c.shlokas ?? []);
  const rows = select.all(slug);
  const mismatch = verses.length !== rows.length
    ? `${verses.length} verses in the source, ${rows.length} in the database`
    : verses.findIndex((v, i) => v.sanskrit !== rows[i].sanskrit);
  if (typeof mismatch === "string" || mismatch >= 0) {
    console.error(`${slug}: verses do not line up (${typeof mismatch === "string" ? mismatch : `verse ${mismatch + 1}`}); reseed this slug instead`);
    failed = true;
    continue;
  }
  let changed = 0;
  verses.forEach((v, i) => {
    const row = rows[i];
    const commentaries = v.commentaries ? JSON.stringify(v.commentaries) : null;
    const sameCommentaries = isDeepStrictEqual(v.commentaries ?? null, row.commentaries && JSON.parse(row.commentaries));
    if (sameCommentaries && TEXT.every((c) => (v[c] ?? null) === row[c])) return;
    changed += 1;
    if (!process.env.DRY_RUN) {
      update.run(...TEXT.map((c) => v[c] ?? null), sameCommentaries ? row.commentaries : commentaries, row.id);
    }
  });
  total += changed;
  console.log(`${slug}: ${changed} of ${rows.length} verses updated`);
}
if (failed) {
  db.exec("ROLLBACK");
  console.error("Nothing written: fix or reseed the documents above first.");
  process.exit(1);
}
db.exec("COMMIT");
console.log(`${process.env.DRY_RUN ? "Would update" : "Updated"} ${total} verses in ${slugs.length} documents`);
