#!/usr/bin/env node
// Uploads a static export (scripts/export-static.sh) to R2, sending only the files that changed.
//
//   node scripts/publish-static.mjs <export dir> <version>
//   PLAN=1 …   # list what would go up, upload nothing      FULL=1 …   # every file, new base version
//   ONLY=documents,veda …   # compare and upload only these top folders; the rest stays as live
//
// Normally run on the production server by scripts/publish-documents.sh (edit documents_source JSON
// → push → the server publishes); see AGENTS.md.
//
// Each local file's MD5 is compared with the live copy (the R2 listing carries MD5s, so nothing is
// downloaded). A file's folder is its first two path parts (documents/rigveda/3/c0.json →
// documents/rigveda), the same rule as staticFolder() in packages/api-client/src/static-data.ts.
// A folder with at most MAX_FILES changed or new files and none removed sends only those files,
// each listed in manifest.json under "files" (path → version); a bigger change sends the whole
// folder under "dirs" (folder → version) and drops that folder's "files" entries. The client
// looks up files[path] → dirs[folder] → version. Unchanged files keep their URL, so their year-long
// Cloudflare cache survives; copies no live manifest entry points at are deleted afterwards
// (scripts/prune-static.mjs), so R2 never keeps two copies of a file. FULL=1 (or no live manifest) uploads every file as a fresh base
// version with no "dirs"/"files": do that when the manifest warns it has grown past ~200 KB.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { join, relative } from "node:path";
import { tmpdir } from "node:os";

const [outDir, version] = process.argv.slice(2);
if (!outDir || !version) throw new Error("usage: publish-static.mjs <export dir> <version>");
const remote = `${process.env.R2_REMOTE ?? "r2"}:${process.env.R2_STATIC_BUCKET ?? "vedicpatro-static"}`;
const VERSION_RE = /^[A-Za-z0-9-]+$/;
// A folder with more changed files than this goes up whole (under "dirs").
const MAX_FILES = 25;
const MANIFEST_WARN_BYTES = 200_000;

const folderOf = (file) => file.split("/").slice(0, -1).slice(0, 2).join("/");
const rclone = (...args) => execFileSync("rclone", args, { encoding: "utf8", maxBuffer: 1 << 30 });
const md5 = (bytes) => createHash("md5").update(bytes).digest("hex");
// Festival and holiday answers carry the time they were made; that alone is not a change.
const withoutStamp = (text) => {
  try {
    const value = JSON.parse(text);
    if (value && typeof value === "object") delete value.generated_at;
    return JSON.stringify(value);
  } catch {
    return text;
  }
};

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

const versionDir = join(outDir, `v${version}`);
// ONLY: a document publish must not touch cities or festivals made from another machine's data.
const only = process.env.ONLY ? process.env.ONLY.split(",").map((d) => `${d.trim()}/`) : null;
const inScope = (file) => !only || only.some((d) => file.startsWith(d));
const local = new Map(walk(versionDir).map((p) => [relative(versionDir, p), p]).filter(([f]) => inScope(f)));
const newManifest = JSON.parse(readFileSync(join(outDir, "manifest.json"), "utf8"));

let live = null;
if (!process.env.FULL) {
  try {
    live = JSON.parse(rclone("cat", `${remote}/manifest.json`));
  } catch {
    live = null;
  }
}

const upload = (files, label) => {
  if (process.env.PLAN) {
    console.log(`==> PLAN: would upload ${files.length} files (${label}) to v${version}`);
    return;
  }
  const list = join(mkdtempSync(join(tmpdir(), "static-")), "files.txt");
  writeFileSync(list, files.join("\n") + "\n");
  console.log(`==> Uploading ${files.length} files (${label}) to v${version}`);
  execFileSync(
    "rclone",
    [
      "copy", versionDir, `${remote}/v${version}`, "--files-from-raw", list,
      "--transfers", "32", "--checkers", "32", "--s3-no-check-bucket",
      "--header-upload", "Content-Type: application/json; charset=utf-8",
      "--header-upload", "Cache-Control: public, max-age=31536000, immutable",
    ],
    { stdio: "inherit" },
  );
};

let manifest;
if (!live || typeof live.version !== "string" || !VERSION_RE.test(live.version)) {
  if (only) throw new Error("ONLY needs a live manifest to keep the other folders; publish a full export first");
  upload([...local.keys()], "full export");
  manifest = newManifest;
} else {
  const valid = (o) => Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => typeof v === "string" && VERSION_RE.test(v)));
  const dirs = valid(live.dirs);
  const files = valid(live.files);
  const liveAt = (file) => files[file] ?? dirs[folderOf(file)] ?? live.version;
  // MD5 of every live file, read from the version folder the manifest points it at.
  const liveHash = new Map();
  for (const v of new Set([live.version, ...Object.values(dirs), ...Object.values(files)])) {
    const listing = JSON.parse(rclone("lsjson", "--hash", "--files-only", "--no-mimetype", "--no-modtime", "--fast-list", "-R", `${remote}/v${v}`));
    for (const f of listing) if (inScope(f.Path) && liveAt(f.Path) === v) liveHash.set(f.Path, f.Hashes?.md5 ?? null);
  }
  // folder → changed or new files; past MAX_FILES (or a removed file) the folder goes up whole.
  const changed = new Map();
  const whole = new Set();
  for (const [file, path] of local) {
    const folder = folderOf(file);
    if (whole.has(folder)) continue;
    const bytes = readFileSync(path);
    if (liveHash.get(file) === md5(bytes)) continue;
    if (liveHash.has(file) && bytes.includes("generated_at")) {
      if (withoutStamp(rclone("cat", `${remote}/v${liveAt(file)}/${file}`)) === withoutStamp(bytes.toString("utf8"))) continue;
    }
    const list = changed.get(folder) ?? [];
    list.push(file);
    changed.set(folder, list);
    if (list.length > MAX_FILES) whole.add(folder);
  }
  // A file gone from the export: republish its folder so the old copy is no longer pointed at.
  for (const file of liveHash.keys()) {
    if (local.has(file)) continue;
    whole.add(folderOf(file));
    if (!changed.has(folderOf(file))) changed.set(folderOf(file), []);
  }

  if (changed.size === 0) {
    console.log("==> Nothing changed; live manifest left as it is");
    process.exit(0);
  }
  const toSend = [];
  for (const [folder, list] of [...changed].sort(([a], [b]) => a.localeCompare(b))) {
    if (whole.has(folder)) {
      const all = [...local.keys()].filter((f) => folderOf(f) === folder);
      console.log(`  ${folder}/ whole folder (${all.length} files)`);
      toSend.push(...all);
    } else {
      console.log(`  ${folder}/ ${list.length} file(s): ${list.join(", ")}`);
      toSend.push(...list);
    }
  }
  console.log(`==> ${toSend.length} of ${local.size} files in ${changed.size} folders (${whole.size} whole)`);
  upload(toSend, `${changed.size} folders`);
  for (const [folder, list] of changed) {
    if (whole.has(folder)) {
      dirs[folder] = version;
      for (const f of Object.keys(files)) if (folderOf(f) === folder) delete files[f];
    } else {
      for (const f of list) files[f] = version;
    }
  }
  manifest = { ...(only ? live : newManifest), version: live.version, dirs, files };
}

// The manifest goes last, so it never names files that are not there yet.
const manifestPath = join(outDir, "manifest.json");
const manifestText = JSON.stringify(manifest);
writeFileSync(manifestPath, manifestText);
const manifestBytes = Buffer.byteLength(manifestText);
console.log(`==> manifest.json: ${(manifestBytes / 1024).toFixed(1)} KB`);
if (manifestBytes > MANIFEST_WARN_BYTES) console.warn("!!  manifest.json is past ~200 KB: every client downloads it; rebase with FULL=1 soon");
if (process.env.PLAN) {
  console.log(`==> PLAN: manifest would be ${manifestPath} (not uploaded)`);
  process.exit(0);
}
rclone(
  "copyto", manifestPath, `${remote}/manifest.json`, "--s3-no-check-bucket",
  "--header-upload", "Content-Type: application/json; charset=utf-8",
  "--header-upload", "Cache-Control: public, max-age=300",
);
console.log(`==> Live: https://static.vedicpatro.com/manifest.json (base v${manifest.version}, ${Object.keys(manifest.dirs ?? {}).length} folders, ${Object.keys(manifest.files ?? {}).length} files republished)`);
// The copies this publish replaced go now, so every file is kept once (scripts/prune-static.mjs).
execFileSync("node", [join(import.meta.dirname, "prune-static.mjs")], { stdio: "inherit" });
