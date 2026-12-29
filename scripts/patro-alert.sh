#!/usr/bin/env bash
# Mails ADMIN_EMAILS that something on the server went wrong, with the last journal lines.
# Run as patro-alert@<what>.service: by patro-rust's ExecStopPost on every unclean stop, OnFailure= of
# patro-rust / patro-pg-backup / vedicpatro-fb-daily (<what> = the unit) and by patro-watchdog.sh
# (watchdog-restart, low-memory, disk-full).
# The unit loads the same env files as patro-rust, so SMTP_* and ADMIN_EMAILS come from there.
# One mail per <what> per hour at most, so a flapping service cannot flood the inbox.
set -u
# Each check below fails soft: an unset variable must never stop the one mail that says something broke.
what="${1:?usage: patro-alert.sh <unit or event>}"
stamp="/var/tmp/patro-alert.$(printf '%s' "${what}" | tr -c 'A-Za-z0-9._-' '_')"
now=$(date +%s)
last=$(cat "${stamp}" 2>/dev/null)
if [[ "${last}" =~ ^[0-9]+$ ]] && (( now - last < 3600 )); then
  logger -t patro-alert "skipped ${what}: already mailed within the hour"
  exit 0
fi
if [[ -z "${SMTP_HOST:-}" || -z "${ADMIN_EMAILS:-}" ]]; then
  logger -t patro-alert -p user.err "cannot mail about ${what}: SMTP_HOST or ADMIN_EMAILS unset"
  exit 1
fi
case "${what}" in
  *.service | *.timer) log=$(journalctl -u "${what}" -n 40 --no-pager -o short-iso 2>&1) ;;
  *) log=$(journalctl -t patro-watchdog -n 40 --no-pager -o short-iso 2>&1) ;;
esac
from="${SMTP_FROM:-${SMTP_USER:-patro-alert@$(hostname)}}"
host=$(hostname)
body=$(mktemp)
trap 'rm -f "${body}"' EXIT
{
  printf 'From: %s <%s>\r\n' "${SMTP_FROM_NAME:-Vedic Patro}" "${from}"
  printf 'To: %s\r\n' "${ADMIN_EMAILS}"
  printf 'Subject: [Vedic Patro server] %s on %s\r\n' "${what}" "${host}"
  printf 'Content-Type: text/plain; charset=utf-8\r\n\r\n'
  printf '%s on %s at %s UTC.\n\nLast journal lines:\n\n%s\n' "${what}" "${host}" "$(date -u '+%F %T')" "${log}"
} > "${body}"
# 465 is TLS from the first byte; other ports upgrade with STARTTLS (required unless SMTP_USE_TLS is false).
port="${SMTP_PORT:-587}"
scheme=smtp
tls=(--ssl-reqd)
[[ "${port}" == 465 ]] && scheme=smtps
[[ "${SMTP_USE_TLS:-true}" =~ ^(false|no|0)$ ]] && tls=()
auth=()
[[ -n "${SMTP_USER:-}" ]] && auth=(--user "${SMTP_USER}:${SMTP_PASSWORD:-}")
rcpts=()
IFS=', ' read -r -a list <<< "${ADMIN_EMAILS}"
for r in "${list[@]}"; do [[ -n "${r}" ]] && rcpts+=(--mail-rcpt "${r}"); done
if curl -sS -m 30 ${tls[@]+"${tls[@]}"} ${auth[@]+"${auth[@]}"} --url "${scheme}://${SMTP_HOST}:${port}" \
  --mail-from "${from}" "${rcpts[@]}" -T "${body}"; then
  echo "${now}" > "${stamp}"
  logger -t patro-alert "mailed ${#list[@]} admin(s) about ${what}"
else
  logger -t patro-alert -p user.err "mail about ${what} failed"
  exit 1
fi
