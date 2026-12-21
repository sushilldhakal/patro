#!/usr/bin/env node
// Deletes every file under a v<version>/ folder of the static R2 bucket that the live manifest.json
// no longer points at, so each published file is kept exactly once.
//
//   node scripts/prune-static.mjs      PLAN=1 …   # count what would go, delete nothing
//
// Runs at the end of scripts/publish-static.mjs. A file is live when the manifest maps it to that
// version (files[path] → dirs[folder] → version, as in packages/api-client/src/static-data.ts); a
// client holding an older manifest gets a 404 for a pruned copy and falls back to the API. Files
// written in the last hour are kept: a publish uploads files before it writes the manifest.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const remote = `${process.env.R2_REMOTE ?? "r2"}:${process.env.R2_STATIC_BUCKET ?? "vedicpatro-static"}`;
const VERSION_RE = /^[A-Za-z0-9-]+$/;
const FRESH_MS = 60 * 60 * 1000;
const rclone = (...args) => execFileSync("rclone", args, { encoding: "utf8", maxBuffer: 1 << 30 });
const folderOf = (file) => file.split("/").slice(0, -1).slice(0, 2).join("/");

const live = JSON.parse(rclone("cat", `${remote}/manifest.json`));
if (typeof live.version !== "string" || !VERSION_RE.test(live.version)) throw new Error("live manifest has no valid version: nothing pruned");
const dirs = live.dirs ?? {};
const files = live.files ?? {};
const liveAt = (file) => files[file] ?? dirs[folderOf(file)] ?? live.version;

// version → its unused copies; a version with no live (or fresh) file at all goes in one purge.
const unused = new Map();
const busy = new Set();
let kept = 0;
let count = 0;
let bytes = 0;
const now = Date.now();
for (const line of rclone("lsf", "-R", "--files-only", "--fast-list", "--format", "pst", "--separator", "\t", "--time-format", "RFC3339", "--use-server-modtime", remote).split("\n")) {
  if (!line) continue;
  const [path, size, time] = line.split("\t");
  const slash = path.indexOf("/");
  const top = path.slice(0, slash);
  if (slash < 0 || !top.startsWith("v") || !VERSION_RE.test(top.slice(1))) continue; // manifest.json, learn/, news/…
  const file = path.slice(slash + 1);
  if (liveAt(file) === top.slice(1)) {
    kept++;
    busy.add(top);
  } else if (now - Date.parse(time) > FRESH_MS) {
    unused.set(top, [...(unused.get(top) ?? []), file]);
    count++;
    bytes += Number(size);
  } else busy.add(top);
}
// A manifest that points at nothing means something is wrong with it, not that everything is unused.
if (kept === 0) throw new Error("no live file found for the manifest: nothing pruned");
console.log(`==> prune: ${kept} live files; ${count} unused copies (${(bytes / 1e6).toFixed(0)} MB) in ${unused.size} versions`);
if (process.env.PLAN || count === 0) process.exit(0);
const dir = mkdtempSync(join(tmpdir(), "prune-"));
for (const [top, files] of unused) {
  const args = busy.has(top)
    ? ["delete", `${remote}/${top}`, "--files-from-raw", join(dir, `${top}.txt`)]
    : ["purge", `${remote}/${top}`];
  if (busy.has(top)) writeFileSync(join(dir, `${top}.txt`), files.join("\n") + "\n");
  console.log(`  ${top}/ ${busy.has(top) ? `${files.length} unused files` : "whole version"}`);
  execFileSync("rclone", [...args, "--fast-list", "--checkers", "64", "--transfers", "64", "--s3-no-check-bucket", "-q"], { stdio: "inherit" });
}
console.log(`==> prune: deleted ${count} unused copies`);
