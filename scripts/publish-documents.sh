#!/usr/bin/env bash
# Publishes library documents from the production server: edit
# apps/api/data/documents_source/<slug>.json → push to main → deploy.yml builds export_static →
# scripts/deploy.sh runs this with the slugs whose source changed. Run it by hand over ssh too:
#
#   ssh ubuntu@193.123.67.133 'bash /home/ubuntu/patro/scripts/publish-documents.sh <slug>...'
#   ALL=1  …   # every slug (sync only writes verses that differ)
#   PLAN=1 …   # update documents.db and export, then list what would go to R2; upload/purge nothing
#
# Steps: back up documents.db (VACUUM INTO, last 3 kept) → copy verse text in place
# (scripts/sync-document-text.mjs, verse ids kept) or reseed a new / reshaped slug
# (apps/api/scripts/reseed_document.py, new ids for that slug only) or drop a deleted one →
# export_static against this server's data → scripts/publish-static.mjs (only changed files under
# documents/ and veda/ go up; cities and festivals stay as the Mac's export-static.sh left them)
# → purge nginx's /api/v1/documents and /api/v1/veda cache files → purge the same Cloudflare
# prefixes and static.vedicpatro.com/manifest.json.
# shortcut: sync copies verse text only; a changed title/description/chapter field needs a reseed (RESEED=1).
#
# Root-only secrets on the server: /etc/patro/rclone.conf (R2 remote "r2") and
# /etc/patro/cloudflare-purge-token (Cloudflare purge is skipped with a warning when it is missing).
set -euo pipefail

REPO_DIR="${REPO_DIR:-/home/ubuntu/patro}"
RUST_HOME="${RUST_HOME:-/home/ubuntu/patro-rust}"
EXPORT_BIN="${RUST_HOME}/bin/export_static"
RCLONE_CONF=/etc/patro/rclone.conf
CF_TOKEN=/etc/patro/cloudflare-purge-token
CF_ZONE=8561ae14e0296b407f702fe8bd465664
NGINX_CACHE=/var/cache/nginx/patro

# rust.env names the data dir and the ephemeris files export_static needs, same as the server.
set -a
# shellcheck disable=SC1091
source "${RUST_HOME}/rust.env"
set +a
DATA="${PATRO_RS__DATA_DIR:-${REPO_DIR}/apps/api/data}"
DB="${DATA}/documents.db"
SRC="${REPO_DIR}/apps/api/data/documents_source"

[[ -x "${EXPORT_BIN}" ]] || { echo "${EXPORT_BIN} missing: deploy.yml installs it" >&2; exit 1; }
if [[ -n "${ALL:-}" ]]; then
  mapfile -t slugs < <(find "${SRC}" -maxdepth 1 -name '*.json' ! -name '_*' -exec basename {} .json \; | sort)
else
  slugs=("$@")
fi
(( ${#slugs[@]} )) || { echo "usage: publish-documents.sh <slug>... (or ALL=1)" >&2; exit 1; }
for s in "${slugs[@]}"; do [[ "${s}" =~ ^[a-z0-9-]+$ ]] || { echo "bad slug: ${s}" >&2; exit 1; }; done

sql() { node --no-warnings -e 'const db=new (require("node:sqlite").DatabaseSync)(process.argv[1]);const r=db.prepare(process.argv[2]).all(...process.argv.slice(3));console.log(r.map(o=>Object.values(o)[0]).join("\n"))' "${DB}" "$@"; }

backups="${DATA}/backups"
mkdir -p "${backups}"
backup="${backups}/documents-$(date -u +%Y%m%dT%H%M%S).db"
echo "==> Backing up documents.db to ${backup}"
sql "VACUUM INTO '${backup}'" >/dev/null
ls -1t "${backups}"/documents-*.db | tail -n +4 | xargs -r rm -f

reseed=()
for s in "${slugs[@]}"; do
  if [[ ! -f "${SRC}/${s}.json" ]]; then
    echo "${s}: source removed, dropping it from documents.db"
    sql "DELETE FROM shlokas WHERE document_slug = ?" "${s}" >/dev/null
    sql "DELETE FROM documents WHERE slug = ?" "${s}" >/dev/null
  elif [[ -n "${RESEED:-}" || -z "$(sql "SELECT slug FROM documents WHERE slug = ?" "${s}")" ]]; then
    reseed+=("${s}")
  elif ! node --no-warnings "${REPO_DIR}/scripts/sync-document-text.mjs" "${DB}" "${SRC}" "${s}"; then
    reseed+=("${s}")
  fi
done
if (( ${#reseed[@]} )); then
  echo "==> Reseeding ${reseed[*]} (their verse ids change)"
  python3 "${REPO_DIR}/apps/api/scripts/reseed_document.py" "${DB}" "${SRC}" "${reseed[@]}"
fi

OUT="${RUST_HOME}/static-export"
VERSION="$(date -u +%Y%m%d%H%M)-$(git -C "${REPO_DIR}" rev-parse --short HEAD)"
YEAR="$(date -u +%Y)"
rm -rf "${OUT}"
echo "==> Exporting static data (v${VERSION})"
(cd "${REPO_DIR}/apps/rust" && "${EXPORT_BIN}" "${OUT}" "${VERSION}" "$((YEAR - 1))" "$((YEAR + 2))")
sudo env RCLONE_CONFIG="${RCLONE_CONF}" PLAN="${PLAN:-}" ONLY=documents,veda node "${REPO_DIR}/scripts/publish-static.mjs" "${OUT}" "${VERSION}"
[[ -z "${PLAN:-}" ]] || exit 0

echo "==> Purging nginx cache for /api/v1/documents and /api/v1/veda"
# grep exits 1 when nothing is cached; that must not stop the Cloudflare purge below.
{ sudo grep -rlaZE '^KEY: [^|]*/api/v1/(documents|veda)' "${NGINX_CACHE}" 2>/dev/null || true; } | sudo xargs -0r rm -f

if sudo test -s "${CF_TOKEN}"; then
  echo "==> Purging Cloudflare"
  # The header comes from a pipe, so the token never shows in the process list.
  sudo cat "${CF_TOKEN}" | sed 's/^/Authorization: Bearer /' | curl -fsS -X POST \
    "https://api.cloudflare.com/client/v4/zones/${CF_ZONE}/purge_cache" -H @- -H "Content-Type: application/json" \
    --data '{"prefixes":["www.vedicpatro.com/api/v1/documents","www.vedicpatro.com/api/v1/veda","static.vedicpatro.com/manifest.json"]}' \
    | grep -q '"success":true' || { echo "Cloudflare purge failed" >&2; exit 1; }
else
  echo "!!  ${CF_TOKEN} missing: Cloudflare not purged (API answers stay cached until they expire)" >&2
fi
echo "==> Published ${slugs[*]}"
