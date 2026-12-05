#!/bin/sh
# Builds DATABASE_URL from POSTGRES_* and the Docker secret, unless already set.
# The password must be URL-safe (generate with: openssl rand -hex 24).
set -eu
if [ -z "${DATABASE_URL:-}" ] && [ -f /run/secrets/postgres_password ]; then
  DB_PASS="$(cat /run/secrets/postgres_password)"
  export DATABASE_URL="postgres://${POSTGRES_USER}:${DB_PASS}@${POSTGRES_HOST:-db}:5432/${POSTGRES_DB}"
fi
exec "$@"
