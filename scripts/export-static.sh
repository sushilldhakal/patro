#!/usr/bin/env bash
# Library document edits publish themselves from the production server (scripts/publish-documents.sh,
# run by scripts/deploy.sh on push: edit documents_source JSON → push → the server publishes). Use this
# script on the Mac only for a FULL=1 rebase or a non-document change, from a copy of production's data.
#
# Phase 2 static data: export the read-only API answers (documents, veda, cities) as JSON and
# upload them to R2, served at https://static.vedicpatro.com. Rerun whenever documents.db or
# cities.db changes. Needs the data DBs (apps/api/data) and an rclone remote for R2.
#
#   scripts/export-static.sh            # export + upload the changed folders (version = date + git sha)
#   DRY_RUN=1 scripts/export-static.sh  # export only
#   FULL=1 scripts/export-static.sh     # upload every file as a fresh base version
#   PLAN=1 scripts/export-static.sh     # list the folders that would be uploaded, upload nothing
#
# Only files that differ from the live ones are uploaded (scripts/publish-static.mjs); manifest.json
# maps them to the new version under "files" (a few files) or "dirs" (whole folders) and goes up last (5-minute cache), so a
# client never sees a manifest naming files that are not there yet. Then every copy the new manifest
# no longer points at is deleted (scripts/prune-static.mjs), so R2 keeps each file once.
#
# The verse ids in the files come from the documents.db the export reads: export from a copy of
# production's documents.db (PATRO_RS__DATA_DIR), not the local one, or every file differs.
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
REMOTE="${R2_REMOTE:-r2}"
BUCKET="${R2_STATIC_BUCKET:-vedicpatro-static}"
OUT="${OUT_DIR:-${REPO_DIR}/apps/rust/target/static-export}"
VERSION="${VERSION:-$(date -u +%Y%m%d)-$(git -C "${REPO_DIR}" rev-parse --short HEAD)}"
YEAR="$(date -u +%Y)"

cd "${REPO_DIR}/apps/rust"
rm -rf "${OUT}"
cargo build -j 2 --bin export_static
./target/debug/export_static "${OUT}" "${VERSION}" "$((YEAR - 1))" "$((YEAR + 2))"

if [[ -n "${DRY_RUN:-}" ]]; then
  echo "==> Dry run: ${OUT} (not uploaded)"
  exit 0
fi

node "${REPO_DIR}/scripts/publish-static.mjs" "${OUT}" "${VERSION}"
