#!/bin/bash
# Backup: pg_dump (custom format) + uploads volume → restic repository on Cloudflare R2.
# Runs inside the `backup` container (scheduled by supercronic).
#   backup.sh           dump + backup + forget/prune
#   backup.sh --check   restic check (integrity, scheduled weekly)
# Exits non-zero on failure; pings BACKUP_HEALTHCHECK_URL (success) or <url>/fail.
set -euo pipefail

: "${RESTIC_REPOSITORY:?RESTIC_REPOSITORY is required}"
: "${RESTIC_PASSWORD:?RESTIC_PASSWORD is required}"
: "${UPLOADS_DIR:=/data/uploads}"
# Fixed path so restic sees the same file across snapshots (dedup, parent detection).
DUMP_DIR=/tmp/wesele-dump
mkdir -p "$DUMP_DIR"

ping_hc() {
  [ -n "${BACKUP_HEALTHCHECK_URL:-}" ] || return 0
  curl -fsS -m 10 --retry 3 -o /dev/null "${BACKUP_HEALTHCHECK_URL}$1" || true
}

on_exit() {
  local code=$?
  rm -rf "$DUMP_DIR"
  if [ "$code" -ne 0 ]; then
    echo "[backup] FAILED (exit $code)" >&2
    ping_hc "/fail"
  fi
}
trap on_exit EXIT

if [ -n "${PGPASSFILE_SECRET:-}" ] && [ -f "$PGPASSFILE_SECRET" ]; then
  export PGPASSWORD="$(cat "$PGPASSFILE_SECRET")"
fi

# First run: initialise the repository if it does not exist yet.
if ! restic cat config >/dev/null 2>&1; then
  echo "[backup] initialising restic repository"
  restic init
fi

if [ "${1:-}" = "--check" ]; then
  echo "[backup] restic check"
  restic check --read-data-subset=5%
  ping_hc ""
  exit 0
fi

echo "[backup] pg_dump ${PGDATABASE}@${PGHOST}"
pg_dump -Fc --no-owner -f "$DUMP_DIR/wesele.dump"

echo "[backup] restic backup"
restic backup --host wesele --tag wesele \
  "$DUMP_DIR/wesele.dump" "$UPLOADS_DIR"

echo "[backup] restic forget --prune"
restic forget --host wesele --tag wesele --prune \
  --keep-hourly 48 --keep-daily 7 --keep-weekly 4 --keep-monthly 6

ping_hc ""
echo "[backup] done"
