#!/bin/bash
# Restore a restic snapshot: database dump and/or uploads. DESTRUCTIVE.
# Run from the VPS host (see README "Restoring backups"):
#
#   docker compose stop wesele-app worker
#   docker compose run -T --rm -v wesele_uploads:/restore/uploads backup \
#     restore.sh --yes [--snapshot <id>|latest] [--db-only|--uploads-only]
#   docker compose start wesele-app worker
#
# List snapshots: docker compose run -T --rm backup restic snapshots
# The uploads volume is mounted read-write at /restore/uploads via -v above
# (the service's own /data/uploads mount is read-only).
set -euo pipefail

SNAPSHOT=latest
MODE=all
CONFIRMED=no
while [ "$#" -gt 0 ]; do
  case "$1" in
    --snapshot) SNAPSHOT="$2"; shift 2 ;;
    --db-only) MODE=db; shift ;;
    --uploads-only) MODE=uploads; shift ;;
    --yes) CONFIRMED=yes; shift ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done
[ "$CONFIRMED" = yes ] || { echo "Refusing to run without --yes (this overwrites data)." >&2; exit 2; }

: "${UPLOADS_DIR:=/data/uploads}"          # path as stored in the snapshot
: "${RESTORE_UPLOADS_TO:=/restore/uploads}" # writable mount of the uploads volume
WORK="$(mktemp -d /tmp/wesele-restore.XXXXXX)"
trap 'rm -rf "$WORK"' EXIT

if [ -n "${PGPASSFILE_SECRET:-}" ] && [ -f "$PGPASSFILE_SECRET" ]; then
  export PGPASSWORD="$(cat "$PGPASSFILE_SECRET")"
fi

echo "[restore] restoring snapshot ${SNAPSHOT} → ${WORK}"
restic restore "$SNAPSHOT" --host wesele --target "$WORK"

if [ "$MODE" != uploads ]; then
  DUMP="$(find "$WORK" -name wesele.dump -print -quit)"
  [ -n "$DUMP" ] || { echo "no wesele.dump in snapshot" >&2; exit 1; }
  # Recreate the database instead of `pg_restore --clean`: pg-boss uses
  # partitioned tables whose inherited constraints cannot be dropped one by one.
  echo "[restore] recreating database ${PGDATABASE}"
  psql -d postgres -v ON_ERROR_STOP=1 \
    -c "DROP DATABASE IF EXISTS \"${PGDATABASE}\" WITH (FORCE)" \
    -c "CREATE DATABASE \"${PGDATABASE}\""
  echo "[restore] pg_restore"
  pg_restore --no-owner --exit-on-error -d "$PGDATABASE" "$DUMP"
fi

if [ "$MODE" != db ]; then
  SRC="${WORK}${UPLOADS_DIR}"
  [ -d "$SRC" ] || { echo "no uploads in snapshot" >&2; exit 1; }
  [ -w "$RESTORE_UPLOADS_TO" ] || { echo "mount the uploads volume rw at ${RESTORE_UPLOADS_TO}" >&2; exit 1; }
  echo "[restore] copying uploads → ${RESTORE_UPLOADS_TO}"
  cp -a "$SRC/." "$RESTORE_UPLOADS_TO/"
fi

echo "[restore] done"
