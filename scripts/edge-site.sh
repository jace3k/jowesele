#!/usr/bin/env bash
# Puts the wedding app behind the server's shared edge, or takes it away.
#
#   scripts/edge-site.sh install   render docker/edge/wesele.caddy with DOMAIN from
#                                  .env, write it to the edge's drop-in directory,
#                                  validate, reload (run after every change to the
#                                  template or to DOMAIN)
#   scripts/edge-site.sh remove    delete the drop-in and reload: the domain stops
#                                  being served, the containers keep running
#
# The edge is the Caddy container of the Fitak repository on the same host: it
# alone publishes 80/443, and imports every *.caddy file in its drop-in directory.
# A broken drop-in would stop its next reload for every site on the server, so
# `install` validates inside the running edge first and puts the previous file
# back (or removes the new one) when validation fails.
#
# Overridable from the shell, not from .env (the app never reads them):
#   EDGE_SITES_DIR   the drop-in directory on the host   (default /srv/edge-sites)
#   EDGE_CONTAINER   the edge's container name            (default fitak-proxy)
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TEMPLATE="$ROOT_DIR/docker/edge/wesele.caddy"
ENV_FILE="$ROOT_DIR/.env"
SITES_DIR="${EDGE_SITES_DIR:-/srv/edge-sites}"
CONTAINER="${EDGE_CONTAINER:-fitak-proxy}"
TARGET="$SITES_DIR/wesele.caddy"
CADDYFILE=/etc/caddy/Caddyfile

die() { printf 'edge-site: %s\n' "$*" >&2; exit 1; }
info() { printf 'edge-site: %s\n' "$*" >&2; }

edge_running() {
  [[ "$(docker inspect -f '{{.State.Running}}' "$CONTAINER" 2>/dev/null)" == true ]] ||
    die "the edge container '$CONTAINER' is not running — start it from the Fitak checkout: ./devops.sh deploy edge"
}

reload() {
  local out
  out="$(docker exec "$CONTAINER" caddy reload --config "$CADDYFILE" 2>&1)" ||
    { printf '%s\n' "$out" >&2; die "the edge refused the reload — it keeps serving its previous configuration"; }
  info "edge reloaded"
}

install_site() {
  [[ -f "$ENV_FILE" ]] || die "$ENV_FILE is missing (copy .env.example)"
  local domain
  domain="$(grep -E '^[[:space:]]*DOMAIN=' "$ENV_FILE" | tail -n 1 | cut -d= -f2- | tr -d '"'"'"' \r')"
  # Goes verbatim into a Caddyfile, so only a plain hostname is accepted.
  [[ "$domain" =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$ ]] ||
    die "DOMAIN in .env must be a public hostname like nasze-wesele.pl (got '$domain')"

  [[ -d "$SITES_DIR" ]] ||
    die "$SITES_DIR does not exist — './devops.sh deploy edge' in the Fitak checkout creates it"
  [[ -w "$SITES_DIR" ]] ||
    die "$SITES_DIR is not writable — sudo chown \"\$USER\": $SITES_DIR"
  edge_running

  local backup=""
  if [[ -f "$TARGET" ]]; then
    backup="$(mktemp)"
    cp "$TARGET" "$backup"
  fi

  sed "s/__DOMAIN__/$domain/g" "$TEMPLATE" > "$TARGET.tmp"
  mv "$TARGET.tmp" "$TARGET"

  if ! docker exec "$CONTAINER" caddy validate --config "$CADDYFILE" >/dev/null 2>&1; then
    if [[ -n "$backup" ]]; then mv "$backup" "$TARGET"; else rm -f "$TARGET"; fi
    docker exec "$CONTAINER" caddy validate --config "$CADDYFILE" 2>&1 | grep -iv '"level":"info"' >&2 || true
    die "the edge rejected the new site block — the previous state is back, nothing was reloaded"
  fi
  [[ -z "$backup" ]] || rm -f "$backup"

  reload
  info "https://$domain (and www.$domain) → wesele-app:3000"
}

remove_site() {
  [[ -f "$TARGET" ]] || { info "$TARGET does not exist — nothing to remove"; return 0; }
  edge_running
  rm -f "$TARGET"
  reload
  info "removed $TARGET — the domain is no longer served"
}

case "${1:-}" in
  install) install_site ;;
  remove) remove_site ;;
  *) die "usage: scripts/edge-site.sh install|remove" ;;
esac
