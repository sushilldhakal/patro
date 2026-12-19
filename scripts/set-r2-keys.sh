#!/usr/bin/env bash
# Puts new R2 keys on the production box (run there: bash ~/patro/scripts/set-r2-keys.sh). Each key is
# typed at a hidden prompt, so it never passes through chat, a command line or shell history.
# - Backup key: an R2 token with Object Read & Write on the `vedicpatro-backups` bucket only
#   (scripts/pg-backup.sh uses it; it can never sign a link to anything).
# - Server key: the replacement for the shared R2_* key (Object Read & Write on `vedicpatro`: the API
#   signs library links and stores family media with it). The server restarts to pick it up.
# Leave a key ID blank to skip it.
set -euo pipefail
ENV_FILE=/home/ubuntu/patro/.env

set_var() {
  sudo sed -i "/^$1=/d" "$ENV_FILE"
  printf '%s=%s\n' "$1" "$2" | sudo tee -a "$ENV_FILE" > /dev/null
}

read -rp "Backup key ID (vedicpatro-backups token; blank to skip): " backup_id
if [[ -n "$backup_id" ]]; then
  read -rsp "Backup secret: " backup_secret; echo
  endpoint=$(sudo grep -E '^R2_S3_ENDPOINT=' "$ENV_FILE" | head -1 | cut -d= -f2-)
  set_var BACKUP_R2_ACCESS_KEY_ID "$backup_id"
  set_var BACKUP_R2_SECRET_ACCESS_KEY "$backup_secret"
  set_var BACKUP_R2_BUCKET vedicpatro-backups
  set_var BACKUP_R2_S3_ENDPOINT "$endpoint"
  echo "backup key set"
fi

read -rp "New server key ID (vedicpatro token; blank to skip): " server_id
if [[ -n "$server_id" ]]; then
  read -rsp "New server secret: " server_secret; echo
  set_var R2_ACCESS_KEY_ID "$server_id"
  set_var R2_SECRET_ACCESS_KEY "$server_secret"
  sudo systemctl restart patro-rust
  echo "server key set, patro-rust restarted"
fi
