#!/usr/bin/env bash
set -euo pipefail

# Production deploy script (executed on Ubuntu server "peralta" inside /opt/vh-platform)
# Never resets MongoDB volumes or runs development seed scripts.
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

NEW_TAG="${1:-}"
if [ -n "$NEW_TAG" ]; then
  if [ ! -f .env ]; then
    echo "ERROR: .env not found in $ROOT_DIR"
    exit 1
  fi
  PREV_TAG="$(grep -E '^IMAGE_TAG=' .env | cut -d= -f2 || echo 'latest')"
  echo "$PREV_TAG" > .previous_tag
  sed -i.bak "s|^IMAGE_TAG=.*|IMAGE_TAG=${NEW_TAG}|" .env && rm -f .env.bak
fi

echo "Ensuring MongoDB is running (data preserved)..."
docker compose up -d mongodb

echo "Pulling latest configured application images..."
docker compose pull backend frontend

echo "Recreating backend, frontend, and nginx..."
docker compose up -d --no-deps backend frontend nginx

echo "Waiting for health checks on http://127.0.0.1:8080..."
for i in $(seq 1 18); do
  if curl -fsS http://127.0.0.1:8080/healthz >/dev/null 2>&1 && \
     curl -fsS http://127.0.0.1:8080/api/v1/health >/dev/null 2>&1; then
    echo "VH. production stack is healthy."
    exit 0
  fi
  sleep 5
done

echo "ERROR: Health check failed."
if [ -f .previous_tag ]; then
  echo "Rollback tag available in .previous_tag: $(cat .previous_tag)"
fi
exit 1
