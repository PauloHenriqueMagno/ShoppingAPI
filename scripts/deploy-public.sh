#!/usr/bin/env bash
# Replace the public API without stopping the live container first.
# Postgres, Redis, proxy, and the test stack stay up.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
COMPOSE_FILE="$ROOT/docker-compose.public.yml"
CADDYFILE="$ROOT/deploy/public/Caddyfile"
PROJECT="shopping-api-public"
LIVE_NAME="shopping-api-public"
NEXT_NAME="shopping-api-public-next"
IMAGE="shopping-api-public:next"
NETWORK="shopping-api-public"
HEALTH_URL="http://127.0.0.1:3000/health"

compose() {
  docker compose -p "$PROJECT" -f "$COMPOSE_FILE" "$@"
}

write_upstream() {
  local upstream="$1"
  cat > "$CADDYFILE" <<EOF
# Public stack proxy. Cloudflare Tunnel sends traffic here.
# The deploy script rewrites the upstream while replacing the API container.
:80 {
	reverse_proxy ${upstream}:3000
}
EOF
}

reload_proxy() {
  docker exec shopping-api-public-proxy caddy reload --config /etc/caddy/Caddyfile
}

wait_healthy() {
  local container="$1"
  local attempt
  for attempt in $(seq 1 40); do
    if docker exec "$container" curl -fsS "$HEALTH_URL" >/dev/null 2>&1; then
      return 0
    fi
    sleep 3
  done
  echo "Container $container did not become healthy." >&2
  return 1
}

container_exists() {
  docker inspect "$1" >/dev/null 2>&1
}

start_tunnel_if_configured() {
  if [ -n "${TUNNEL_TOKEN:-}" ]; then
    compose --profile tunnel up -d
  fi
}

# Keep serving from the replacement container and give it the live name.
restore_next_as_live() {
  if ! container_exists "$NEXT_NAME"; then
    return 1
  fi

  docker rm -f "$LIVE_NAME" >/dev/null 2>&1 || true
  docker rename "$NEXT_NAME" "$LIVE_NAME"
  write_upstream "$LIVE_NAME"
  if ! reload_proxy; then
    echo "Proxy reload failed while restoring $LIVE_NAME." >&2
    return 1
  fi
}

# Recreate the live name while traffic stays on the replacement container.
recreate_live_from_next() {
  write_upstream "$NEXT_NAME"
  if ! reload_proxy; then
    echo "Proxy reload failed while switching traffic to $NEXT_NAME." >&2
    return 1
  fi

  if ! compose up -d --no-deps --force-recreate app; then
    echo "Failed to recreate $LIVE_NAME. Traffic remains on $NEXT_NAME." >&2
    return 1
  fi

  if ! wait_healthy "$LIVE_NAME"; then
    echo "Main container failed after the switch. Traffic remains on $NEXT_NAME." >&2
    return 1
  fi

  write_upstream "$LIVE_NAME"
  if ! reload_proxy; then
    echo "Proxy reload failed after recreating $LIVE_NAME. Traffic remains on $NEXT_NAME." >&2
    return 1
  fi
  docker rm -f "$NEXT_NAME"
}

# First boot: no live public API yet.
if ! container_exists "$LIVE_NAME"; then
  if container_exists "$NEXT_NAME"; then
    echo "Live container is missing. Recreating it while $NEXT_NAME stays up."
    if recreate_live_from_next; then
      start_tunnel_if_configured
      echo "Public API recovered. Live container is $LIVE_NAME."
      exit 0
    fi

    restore_next_as_live || true
    exit 1
  fi

  write_upstream "$LIVE_NAME"
  compose up -d --build
  start_tunnel_if_configured
  echo "Public stack started."
  exit 0
fi

echo "Building the next public image. The live API stays up."
compose build app
docker tag shopping-api-public:current "$IMAGE"

docker rm -f "$NEXT_NAME" >/dev/null 2>&1 || true

# Start the replacement on the public network with the same Portainer env as the live container.
docker run -d \
  --name "$NEXT_NAME" \
  --network "$NETWORK" \
  --restart unless-stopped \
  --env-file <(docker inspect "$LIVE_NAME" --format '{{range .Config.Env}}{{println .}}{{end}}') \
  "$IMAGE"

if ! wait_healthy "$NEXT_NAME"; then
  docker rm -f "$NEXT_NAME" >/dev/null 2>&1 || true
  echo "Replacement failed health checks. Live public API was left running." >&2
  exit 1
fi

write_upstream "$NEXT_NAME"
reload_proxy

# Live name is now free. Recreate the main container, then switch traffic back.
docker rm -f "$LIVE_NAME"
if ! recreate_live_from_next; then
  restore_next_as_live || true
  exit 1
fi

start_tunnel_if_configured

echo "Public API replaced. Live container is $LIVE_NAME."
