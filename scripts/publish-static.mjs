#!/usr/bin/env node
// Uploads a static export (scripts/export-static.sh) to R2, sending only the folders that changed.
//
//   node scripts/publish-static.mjs <export dir> <version>
//
// A file's folder is its first two path parts (documents/rigveda/3/c0.json → documents/rigveda),
// the same rule as staticFolder() in packages/api-client/src/static-data.ts. Each local file's MD5
// is compared with the live copy (the R2 listing carries MD5s, so nothing is downloaded); a folder
// with any difference is uploaded whole to v<version>/, and manifest.json maps it there under
// "dirs". Everything else stays where the live manifest already points. FULL=1 uploads every file
// and starts a fresh base version with no "dirs" (also done when there is no live manifest).
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { join, relative } from "node:path";
import { tmpdir } from "node:os";

const [outDir, version] = process.argv.slice(2);
if (!outDir || !version) throw new Error("usage: publish-static.mjs <export dir> <version>");
const remote = `${process.env.R2_REMOTE ?? "r2"}:${process.env.R2_STATIC_BUCKET ?? "vedicpatro-static"}`;
const VERSION_RE = /^[A-Za-z0-9-]+$/;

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
const local = new Map(walk(versionDir).map((p) => [relative(versionDir, p), p]));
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
    process.exit(0);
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
  upload([...local.keys()], "full export");
  manifest = newManifest;
} else {
  const dirs = Object.fromEntries(
    Object.entries(live.dirs ?? {}).filter(([, v]) => typeof v === "string" && VERSION_RE.test(v)),
  );
  // MD5 of every live file, read from the version folder its folder points at.
  const liveHash = new Map();
  for (const v of new Set([live.version, ...Object.values(dirs)])) {
    const listing = JSON.parse(rclone("lsjson", "--hash", "--files-only", "-R", `${remote}/v${v}`));
    for (const f of listing) {
      if ((dirs[folderOf(f.Path)] ?? live.version) === v) liveHash.set(f.Path, f.Hashes?.md5 ?? null);
    }
  }
  const changed = new Set();
  for (const [file, path] of local) {
    const folder = folderOf(file);
    if (changed.has(folder)) continue;
    const bytes = readFileSync(path);
    if (liveHash.get(file) === md5(bytes)) continue;
    if (liveHash.has(file) && bytes.includes("generated_at")) {
      const at = dirs[folder] ?? live.version;
      if (withoutStamp(rclone("cat", `${remote}/v${at}/${file}`)) === withoutStamp(bytes.toString("utf8"))) continue;
    }
    changed.add(folder);
  }
  // A file gone from the export: republish its folder so the old copy is no longer pointed at.
  for (const file of liveHash.keys()) if (!local.has(file)) changed.add(folderOf(file));

  if (changed.size === 0) {
    console.log("==> Nothing changed; live manifest left as it is");
    process.exit(0);
  }
  const toSend = [...local.keys()].filter((f) => changed.has(folderOf(f)));
  console.log(`==> Changed folders (${changed.size}, ${toSend.length} of ${local.size} files): ${[...changed].sort().join(", ")}`);
  upload(toSend, `${changed.size} folders`);
  for (const folder of changed) dirs[folder] = version;
  manifest = { ...newManifest, version: live.version, dirs };
}

// The manifest goes last, so it never names files that are not there yet.
const manifestPath = join(outDir, "manifest.json");
writeFileSync(manifestPath, JSON.stringify(manifest));
rclone(
  "copyto", manifestPath, `${remote}/manifest.json`, "--s3-no-check-bucket",
  "--header-upload", "Content-Type: application/json; charset=utf-8",
  "--header-upload", "Cache-Control: public, max-age=300",
);
console.log(`==> Live: https://static.vedicpatro.com/manifest.json (base v${manifest.version}, ${Object.keys(manifest.dirs ?? {}).length} republished folders)`);
