#!/usr/bin/env bash
# Waits for CI (ci.yml) on this commit and fails unless it passed, so code that builds but fails its
# checks is never deployed or published as an update. Run in GitHub Actions with GH_TOKEN set
# (actions: read); GITHUB_REPOSITORY and GITHUB_SHA come from the runner.
set -euo pipefail

for _ in $(seq 1 120); do
  read -r status conclusion < <(gh api \
    "repos/${GITHUB_REPOSITORY}/actions/workflows/ci.yml/runs?head_sha=${GITHUB_SHA}&per_page=1" \
    --jq '.workflow_runs[0] | "\(.status // "none") \(.conclusion // "none")"')
  if [[ "${status}" == "completed" ]]; then
    [[ "${conclusion}" == "success" ]] && { echo "CI passed on ${GITHUB_SHA}."; exit 0; }
    echo "CI ended '${conclusion}' on ${GITHUB_SHA}: not going ahead." >&2
    exit 1
  fi
  sleep 15
done
echo "CI did not finish on ${GITHUB_SHA} within 30 minutes." >&2
exit 1
