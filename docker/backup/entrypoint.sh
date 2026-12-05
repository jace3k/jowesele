#!/bin/bash
# Generates the crontab from env (BACKUP_CRON, BACKUP_CHECK_CRON) and runs supercronic.
# Any other command is executed directly, e.g.:
#   docker compose run --rm backup backup.sh
#   docker compose run --rm backup restore.sh latest
set -euo pipefail

if [ "$#" -gt 0 ]; then
  exec "$@"
fi

: "${BACKUP_CRON:=0 3 * * *}"
: "${BACKUP_CHECK_CRON:=30 4 * * 0}"

cat > /tmp/crontab <<CRON
${BACKUP_CRON} /usr/local/bin/backup.sh
${BACKUP_CHECK_CRON} /usr/local/bin/backup.sh --check
CRON

echo "[backup] schedule (TZ=${TZ}):"
cat /tmp/crontab
exec supercronic -passthrough-logs /tmp/crontab
