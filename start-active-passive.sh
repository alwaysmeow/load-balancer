#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")"

docker compose -f docker-compose.yml -f docker-compose.active-passive.yml up -d --no-build --force-recreate nginx
docker compose -f docker-compose.yml -f docker-compose.active-passive.yml up -d --no-build
