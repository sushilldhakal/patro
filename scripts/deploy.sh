#!/usr/bin/env bash
# Monorepo deploy — GitHub Actions runs this on the VM over SSH on every push
# to main. Pulls once, then deploys whichever apps changed since their last
# successful deploy (recorded in .deploy/<app>.sha):
#   apps/web, packages/*, locks   → scripts/deploy-web.sh        (.well-known + redirects.map only; site is on Cloudflare)
#   apps/rust, festival rules     → scripts/deploy-rust.sh       (Rust API: install Actions build, swap, health check)
#   apps/api/data/documents_source → scripts/publish-documents.sh (documents.db + static R2 copies, changed slugs only)
# The mobile app ships through EAS, not this script.
# FORCE_DEPLOY=all|web|rust deploys regardless of changes.
set -euo pipefail

REPO_DIR="${REPO_DIR:-/home/ubuntu/patro}"
# deploy.yml passes the commit it built, so the code matches the Rust binary built from it.
DEPLOY_REF="${DEPLOY_REF:-main}"
STATE_DIR="${REPO_DIR}/.deploy"

cd "${REPO_DIR}"

# Pull, then re-run the freshly pulled copy of this script (bash keeps reading
# the file it started with, so new steps would otherwise wait a deploy).
if [[ "${DEPLOY_PULLED:-0}" != "1" ]]; then
  echo "==> Pulling latest code (${DEPLOY_REF})"
  git fetch origin "${DEPLOY_REF}"
  git reset --hard FETCH_HEAD
  export DEPLOY_PULLED=1
  exec bash "${REPO_DIR}/scripts/deploy.sh" "$@"
fi

mkdir -p "${STATE_DIR}"
HEAD_SHA="$(git rev-parse HEAD)"

# True when anything under the given paths changed since this app's last
# successful deploy, or when there is no usable record of one.
changed_since_last_deploy() {
  local app="$1"; shift
  local last
  last="$(cat "${STATE_DIR}/${app}.sha" 2>/dev/null || true)"
  [[ -n "${last}" ]] || return 0
  git cat-file -e "${last}^{commit}" 2>/dev/null || return 0
  [[ -n "$(git diff --name-only "${last}" HEAD -- "$@")" ]]
}

force="${FORCE_DEPLOY:-}"

if [[ "${force}" == "all" || "${force}" == "web" ]] \
  || changed_since_last_deploy web apps/web packages package.json package-lock.json; then
  echo "==> Deploying website"
  bash scripts/deploy-web.sh
  echo "${HEAD_SHA}" > "${STATE_DIR}/web.sha"
else
  echo "==> Website unchanged — skipping"
fi

# The Rust API, the only API server. Its rules and fonts (apps/rust/rules, apps/rust/assets, and the
# festival rules shared with the app in packages/domain/src/festivals/rules) are compiled into it.
if [[ -z "${RUST_BIN:-}" ]]; then
  # deploy.yml builds the server only for pushes that touch apps/rust, and sends no binary otherwise
  echo "==> Rust API not built in this push — skipping"
elif [[ "${force}" == "all" || "${force}" == "rust" ]] \
  || changed_since_last_deploy rust apps/rust packages/domain/src/festivals/rules packages/api-client/contracts; then
  echo "==> Deploying Rust API"
  bash scripts/deploy-rust.sh
  echo "${HEAD_SHA}" > "${STATE_DIR}/rust.sha"
else
  echo "==> Rust API unchanged — skipping"
fi

# Library documents: deploy.yml sends export_static (built from this commit) whenever apps/rust or
# documents_source changed; install it, then publish the slugs whose source changed.
RUST_HOME="${RUST_HOME:-/home/ubuntu/patro-rust}"
if [[ -n "${EXPORT_BIN:-}" && -f "${EXPORT_BIN}" && -d "${RUST_HOME}/bin" ]]; then
  install -m 755 "${EXPORT_BIN}" "${RUST_HOME}/bin/export_static"
fi
docs=apps/api/data/documents_source
last_docs="$(cat "${STATE_DIR}/docs.sha" 2>/dev/null || true)"
if [[ -z "${last_docs}" ]] || ! git cat-file -e "${last_docs}^{commit}" 2>/dev/null; then
  echo "==> No record of a documents publish: recording ${HEAD_SHA} (run scripts/publish-documents.sh by hand for older edits)"
  echo "${HEAD_SHA}" > "${STATE_DIR}/docs.sha"
else
  mapfile -t slugs < <(git diff --name-only "${last_docs}" HEAD -- "${docs}" | sed -n "s#^${docs}/\([^_/][^/]*\)\.json\$#\1#p" | sort -u)
  if (( ${#slugs[@]} )); then
    echo "==> Publishing documents: ${slugs[*]}"
    bash scripts/publish-documents.sh "${slugs[@]}"
  else
    echo "==> Documents unchanged — skipping"
  fi
  echo "${HEAD_SHA}" > "${STATE_DIR}/docs.sha"
fi

echo "Deploy successful."
