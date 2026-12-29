#!/bin/sh
# Write requirepass from REDIS_PASSWORD without putting the secret on redis-server argv.
set -eu

if [ -z "${REDIS_PASSWORD:-}" ]; then
  echo "REDIS_PASSWORD must be set" >&2
  exit 1
fi

umask 077
escaped="$(printf '%s' "$REDIS_PASSWORD" | sed 's/\\/\\\\/g; s/"/\\"/g')"
printf 'requirepass "%s"\n' "$escaped" > /tmp/redis.conf
exec redis-server /tmp/redis.conf
