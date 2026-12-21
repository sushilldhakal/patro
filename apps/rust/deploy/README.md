# Deploying the Rust API

**Every push to `main`** runs `.github/workflows/deploy.yml`, which SSHes to the VM and runs
`scripts/deploy.sh`. That script pulls `main` and, when `apps/rust` (which holds the festival
rules and fonts compiled in) changed since the last good deploy, runs `scripts/deploy-rust.sh`:

1. builds `vedic-patro` in release mode on the VM, at `nice 19` so the live servers keep their CPU;
2. swaps `~/patro-rust/bin/vedic-patro` in atomically, keeping the old one as `vedic-patro.prev`;
3. installs `patro-rust.service` and `patro-rust.socket` when they changed (systemd then owns
   127.0.0.1:8000, so a restart queues requests instead of nginx answering 502);
4. restarts `patro-rust` and waits for `/health`;
5. if it never answers, puts the previous binary back (stopping the socket, since an older binary
   binds the port itself) and fails the deploy.

`nginx/` holds copies of the live sites (`/etc/nginx/sites-enabled/*`) and the cache snippet
(`snippet-*` = `/etc/nginx/snippets/*`), taken 2026-11-26; nothing
installs them. Edit the live file, reload nginx, then copy it here.

**CI** (`.github/workflows/ci.yml`, job `rust`) runs `cargo fmt --check`, clippy with warnings
denied and every crate's tests on each push and pull request. The root package's HTTP golden
tests need the city database and the ephemeris files, so they run on a developer machine.

## One-time setup of a new box (not part of the push deploy)

`stage.sh <binary> [data_dir]` creates `~/patro-rust` on the box: the binary, the large data
files (they are not in git), `rust.env` (built on the server from `.env`, so no secret is
copied; an existing one is kept unless `FORCE_ENV=1`), and the `patro-rust` service and socket.
The server listens on `127.0.0.1:8000`, where nginx sends `/api`.

## Rust is the only API server (since 2026-11-25)

The Python service, its deploy step and the cutover/rollback scripts are gone; nothing links to
Python any more. Each push deploys through `scripts/deploy.sh`: the binary from GitHub Actions is
swapped in, and the deploy waits for `GET /ready` (city database present, account database
answering) or puts the previous binary back. The other units here (`*.service`, `*.timer`) are
installed by the same deploy whenever they differ from the box's copies.

## Shared month results

`PATRO_RS_SHARED_DIR=/var/lib/patro-shared` (in `rust.env`) turns on `/v1/shared/month/{key}`: a
client that computed a month grid PUTs it. Once 5 different callers (IPv4 address or IPv6 /64)
send the same bytes Rust writes `pending/{key}.json` (never served); once it is 24 h old and 10
callers agree, with no two callers sending other bytes, it moves to `checked/{key}.json`. Two
rival callers drop a pending month. nginx serves the GETs straight from `checked/`
(`nginx-shared-month.conf`, placed before `location /api/` in the `vedicpatro` site), so a served
month costs no Rust work and no proxy-cache memory, and Cloudflare keeps it (immutable). Only PUTs
reach Rust. The old `month/` folder is renamed `pending/` on the first vote after the update.
Files are capped at 100,000 / 4 GiB. `DELETE /api/v1/admin/shared/month/{key}` with `x-admin-key`
drops a month; purge the URL it returns from Cloudflare too. The folder is outside `/home/ubuntu` because nginx (www-data) cannot read there.

## Real visitor address, sign-in limits, backups (2026-11-25)

- `nginx-cloudflare-realip.conf` goes in `/etc/nginx/conf.d/`. nginx believes `CF-Connecting-IP`
  only from Cloudflare's ranges, so `$remote_addr` is the real visitor. Every location that reaches
  Rust (the `vedicpatro` `/api/` and shared-month PUT, the sslip host, `rust.vedicpatro.com`) sends
  `CF-Connecting-IP $remote_addr`. Without this, anyone hitting the server directly could fake
  three voters and store a month for everyone. Refresh the ranges from cloudflare.com/ips if they change.
- The same file limits credential POSTs (`/auth/login`, `signup`, social, reset and verify links)
  to 20 a minute per visitor, burst 20, then 429. `/auth/me` and `/auth/refresh` are not counted.
- `patro-pg-backup.timer` runs `scripts/pg-backup.sh` nightly (03:15 Nepal): `pg_dump -Fc` of
  `patro`, plus copies of `cards.sqlite`, `nepse.sqlite` and `documents.db`, to
  `/var/backups/patro` and to R2 under `backups/`, both kept 7 days. A SQLite file that has not
  changed since the last copy is not copied again; the newest copy of each file is never pruned. Set `BACKUP_R2_BUCKET`
  (and `BACKUP_R2_ACCESS_KEY_ID` / `BACKUP_R2_SECRET_ACCESS_KEY` / `BACKUP_R2_S3_ENDPOINT`) in
  `.env` to keep backups in a bucket of their own; without any R2 keys the unit fails.
  Restore with `pg_restore --clean --if-exists -d patro <file>`; gunzip a SQLite copy over the
  file while the server is stopped. Try a restore into a scratch database now and then.
- The server refuses to start with the account database on and no `JWT_SECRET`.
