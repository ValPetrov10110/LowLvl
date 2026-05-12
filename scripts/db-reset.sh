#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
docker compose -f docker/docker-compose.yml down -v
rm -rf docker/postgres-data
docker compose -f docker/docker-compose.yml up -d
echo "Waiting for postgres to be ready..."
until docker exec lowlvl-postgres pg_isready -U lowlvl >/dev/null 2>&1; do
  sleep 1
done
echo "Postgres reset and ready."
