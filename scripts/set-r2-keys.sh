#!/usr/bin/env bash
# Puts new R2 keys on the production box (run there: bash ~/patro/scripts/set-r2-keys.sh). Each key is
# typed at a hidden prompt, so it never passes through chat, a command line or shell history.
# - Backup key: an R2 token with Object Read & Write on the `vedicpatro-backups` bucket only
#   (scripts/pg-backup.sh uses it; it can never sign a link to anything).
# - Server key: the replacement for the shared R2_* key (Object Read & Write on `vedicpatro`: the API
#   signs library links and stores family media with it). The server restarts to pick it up.
# Leave a key ID blank to skip it; a blank secret stops the script before anything is written. The
# .env is copied to .env.bak-<time> (owner-only) first, so a mistake can be put back.
set -euo pipefail
ENV_FILE=/home/ubuntu/patro/.env

backup="$ENV_FILE.bak-$(date +%Y%m%d-%H%M%S)"
sudo install -m 600 -o ubuntu -g ubuntu "$ENV_FILE" "$backup"
echo "saved a copy of .env as $backup"

secret() {
  read -rsp "$1: " value; echo >&2
  [[ -n "$value" ]] || { echo "blank secret: nothing written for this key" >&2; exit 1; }
  printf '%s' "$value"
}

set_var() {
  sudo sed -i "/^$1=/d" "$ENV_FILE"
  printf '%s=%s\n' "$1" "$2" | sudo tee -a "$ENV_FILE" > /dev/null
}

read -rp "Backup key ID (vedicpatro-backups token; blank to skip): " backup_id
if [[ -n "$backup_id" ]]; then
  backup_secret=$(secret "Backup secret")
  endpoint=$(sudo grep -E '^R2_S3_ENDPOINT=' "$ENV_FILE" | head -1 | cut -d= -f2-)
  [[ -n "$endpoint" ]] || { echo "R2_S3_ENDPOINT is not in .env: nothing written" >&2; exit 1; }
  set_var BACKUP_R2_ACCESS_KEY_ID "$backup_id"
  set_var BACKUP_R2_SECRET_ACCESS_KEY "$backup_secret"
  set_var BACKUP_R2_BUCKET vedicpatro-backups
  set_var BACKUP_R2_S3_ENDPOINT "$endpoint"
  echo "backup key set"
fi

read -rp "New server key ID (vedicpatro token; blank to skip): " server_id
if [[ -n "$server_id" ]]; then
  server_secret=$(secret "New server secret")
  set_var R2_ACCESS_KEY_ID "$server_id"
  set_var R2_SECRET_ACCESS_KEY "$server_secret"
  sudo systemctl restart patro-rust
  echo "server key set, patro-rust restarted"
fi
