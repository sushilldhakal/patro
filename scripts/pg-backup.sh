#!/usr/bin/env bash
# Nightly backup (patro-pg-backup.timer, runs as root on the production box).
# - The `patro` Postgres database (accounts, profiles, events, family trees): pg_dump's compressed
#   custom format, checked with pg_restore --list.
# - The server's SQLite stores that git cannot rebuild: cards.sqlite (Lock Screen push tokens),
#   nepse.sqlite (share-price history) and documents.db (published library text; a reseed renumbers
#   verses). Copied with SQLite's backup API, so the running server can keep writing.
# 7 days stay in /var/backups/patro and in R2 under backups/. A SQLite file that is byte-for-byte the
# last copy is not copied again, so the newest copy of each file is never pruned, however old.
# R2: the BACKUP_R2_* settings when set (a bucket and key of their own, never used to sign links),
# else the R2_* ones the API uses. Without keys the unit fails, so a box with no off-site copy shows
# in `systemctl --failed` instead of logging a warning nobody reads.
# Restore: pg_restore --clean --if-exists -d patro patro-YYYYMMDD.dump; a SQLite copy is gunzipped
# over the file while the server is stopped.
set -euo pipefail
DB=patro
DIR=/var/backups/patro
ENV_FILE=/home/ubuntu/patro/.env
KEEP_LOCAL_DAYS=7
KEEP_REMOTE_DAYS=7
SQLITE=(
  /home/ubuntu/patro-rust/cards.sqlite
  /home/ubuntu/patro-rust/nepse.sqlite
  /home/ubuntu/patro/apps/api/data/documents.db
)

day=$(date -u +%Y%m%d)
install -d -m 700 -o postgres -g postgres "$DIR"

dump="$DIR/patro-$day.dump"
runuser -u postgres -- pg_dump -Fc -Z 6 -f "$dump.tmp" "$DB"
mv -f "$dump.tmp" "$dump"
chmod 600 "$dump"
# A dump that pg_restore cannot list is not a backup.
runuser -u postgres -- pg_restore --list "$dump" > /dev/null
logger -t patro-pg-backup "dumped $DB to $dump ($(du -h "$dump" | cut -f1))"
files=("$dump")

for src in "${SQLITE[@]}"; do
  [[ -f "$src" ]] || { logger -t patro-pg-backup -p user.warning "$src missing: not copied"; continue; }
  name=$(basename "$src"); name=${name%.*}
  out="$DIR/$name-$day.sqlite.gz"
  python3 -I - "$src" "$out.db" <<'PY'
import sqlite3, sys
src = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True)
dst = sqlite3.connect(sys.argv[2])
src.backup(dst)
dst.close()
src.close()
PY
  gzip -6 -n -c "$out.db" > "$out.tmp"
  rm -f "$out.db"
  last=$(ls -1 "$DIR"/"$name"-*.sqlite.gz 2>/dev/null | grep -vxF "$out" | sort | tail -1 || true)
  if [[ -n "$last" ]] && cmp -s "$out.tmp" "$last"; then
    rm -f "$out.tmp"
    logger -t patro-pg-backup "$name unchanged since $(basename "$last"): not copied again"
    continue
  fi
  mv -f "$out.tmp" "$out"
  chmod 600 "$out"
  files+=("$out")
done

env_get() { grep -E "^$1=" "$ENV_FILE" | head -1 | cut -d= -f2- | tr -d '"' | tr -d "'" || true; }
pick() { local v; v=$(env_get "BACKUP_$1"); [[ -n "$v" ]] && echo "$v" || env_get "$1"; }
endpoint=$(pick R2_S3_ENDPOINT); bucket=$(pick R2_BUCKET)
key=$(pick R2_ACCESS_KEY_ID); secret=$(pick R2_SECRET_ACCESS_KEY)
if [[ -z "$endpoint" || -z "$bucket" || -z "$key" || -z "$secret" ]]; then
  logger -t patro-pg-backup -p user.err "R2 keys missing in $ENV_FILE: backups kept on this box only"
  echo "R2 keys missing in $ENV_FILE: backups kept on this box only" >&2
  exit 1
fi
base="${endpoint%/}/$bucket"
s3() { curl -fsS --retry 3 --max-time 600 --aws-sigv4 "aws:amz:auto:s3" --user "$key:$secret" "$@"; }

for f in "${files[@]}"; do
  case "$f" in *.dump) prefix=postgres ;; *) prefix=sqlite ;; esac
  s3 -T "$f" "$base/backups/$prefix/$(basename "$f")" > /dev/null
done
logger -t patro-pg-backup "copied ${#files[@]} files to R2 backups/"

# From a list of dated names, the newest of each file (the name without its date).
newest() { sort -r | awk '{ k = $0; sub(/-[0-9]{8}\./, ".", k) } !(k in seen) { seen[k] = 1; print }'; }

# Everything under backups/ dated before the cutoff goes, so a missed night is pruned later too,
# except the newest copy of each file.
cutoff=$(date -u -d "$KEEP_REMOTE_DAYS days ago" +%Y%m%d)
listing=$(s3 "$base?list-type=2&prefix=backups%2F&max-keys=1000")
objects=$(grep -oE '<Key>[^<]+</Key>' <<< "$listing" | sed -E 's#</?Key>##g' || true)
keep=$(newest <<< "$objects")
while read -r object; do
  [[ -n "$object" ]] || continue
  grep -qxF "$object" <<< "$keep" && continue
  dated=$(grep -oE '[0-9]{8}' <<< "$object" | tail -1 || true)
  if [[ -n "$dated" && "$dated" < "$cutoff" ]]; then
    s3 -X DELETE "$base/$object" > /dev/null || logger -t patro-pg-backup -p user.warning "could not delete $object"
  fi
done <<< "$objects"

# Local copies are pruned only once tonight's reached R2, keeping the newest of each file.
keep=$(ls -1 "$DIR" | grep -E '^patro-.*\.dump$|\.sqlite\.gz$' | newest || true)
find "$DIR" -maxdepth 1 -type f \( -name 'patro-*.dump' -o -name '*.sqlite.gz' \) -mtime +$((KEEP_LOCAL_DAYS - 1)) -printf '%f\n' |
  while read -r old; do grep -qxF "$old" <<< "$keep" || rm -f "$DIR/$old"; done
