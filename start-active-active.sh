#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")"

docker compose up -d --no-build --force-recreate nginx
docker compose up -d --no-build
