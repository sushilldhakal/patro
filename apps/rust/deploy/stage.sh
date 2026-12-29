#!/bin/bash
# One-time setup of the Rust server on a new box, port 8000. Writes the binary, data files, rust.env
# and the systemd units, then checks /ready. Pushes to main deploy through scripts/deploy.sh after that.
# An existing rust.env is kept (it holds settings added by hand since); FORCE_ENV=1 rewrites it.
#
#   apps/rust/deploy/stage.sh <binary> [data_dir_with_wide_files]
#
# Needs: ssh access to PROD, a vedic-patro binary built for aarch64 Ubuntu 24.04.
set -euo pipefail
PROD=${PROD:-ubuntu@193.123.67.133}
BIN=${1:?path to the aarch64 vedic-patro binary}
DATA=${2:-}
HERE=$(cd "$(dirname "$0")" && pwd)

ssh "$PROD" 'mkdir -p ~/patro-rust/bin ~/patro-rust/data'
rsync -a --partial "$BIN" "$PROD:patro-rust/bin/vedic-patro.new"
ssh "$PROD" 'chmod +x ~/patro-rust/bin/vedic-patro.new && mv ~/patro-rust/bin/vedic-patro.new ~/patro-rust/bin/vedic-patro'
if [ -n "$DATA" ]; then
  rsync -a --partial "$DATA"/ "$PROD:patro-rust/data/"
fi
# rust.env: built on the server from the Python .env so no secret is printed or copied here.
ssh "$PROD" "FORCE_ENV=${FORCE_ENV:-0} bash -s" <<'REMOTE'
set -euo pipefail
cd ~/patro-rust
if [[ -f rust.env && "${FORCE_ENV}" != "1" ]]; then
  echo "rust.env exists: kept (FORCE_ENV=1 rewrites it)"
  exit 0
fi
db=$(grep -E '^DATABASE_URL=' ~/patro/.env | head -1 | cut -d= -f2- | tr -d '"' | sed -E 's#^postgres(ql)?(\+[a-z0-9]+)?://#postgres://#')
redis=$(grep -E '^REDIS_URL=' ~/patro/.env | head -1 | cut -d= -f2- | tr -d '"')
# Redis database 1 for Rust, so it never reads or overwrites the Python server's cached entries.
redis_rust=$(echo "$redis" | sed -E 's#/[0-9]+$##')/1
sudo install -d -o ubuntu -g ubuntu -m 755 /var/lib/patro-shared /var/lib/patro-shared/month
umask 077
cat > rust.env <<EOF2
PATRO_RS__HOST=127.0.0.1
PATRO_RS__PORT=8000
PATRO_RS__DATA_DIR=/home/ubuntu/patro/apps/api/data
PATRO_RS__LOG_FILTER=info
PATRO_RS_DATABASE_URL=$db
PATRO_RS_REDIS_URL=$redis_rust
PATRO_RS_EPHDATA=/home/ubuntu/patro-rust/data/drik
PATRO_RS_SURYA_CHEB=/home/ubuntu/patro-rust/data/surya/surya.cheb
PATRO_RS_DRIK_CHEB=/home/ubuntu/patro-rust/data/drik/drik.cheb
PATRO_RS_SHARED_DIR=/var/lib/patro-shared
EOF2
REMOTE
# The socket holds port 8000 across restarts (as scripts/deploy-rust.sh installs it).
scp -q "$HERE/patro-rust.service" "$HERE/patro-rust.socket" "$PROD:/tmp/"
ssh "$PROD" 'sudo mv /tmp/patro-rust.service /tmp/patro-rust.socket /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable patro-rust.socket patro-rust >/dev/null 2>&1 && sudo systemctl stop patro-rust && sudo systemctl start patro-rust.socket && sudo systemctl start patro-rust && sleep 4 && systemctl is-active patro-rust && curl -s --max-time 5 -o /dev/null -w "rust on 8000: %{http_code}\n" http://127.0.0.1:8000/ready'
