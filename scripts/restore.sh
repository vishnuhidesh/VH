#!/usr/bin/env bash
set -euo pipefail

# Restore MongoDB from a compressed mongodump archive
# Usage: ./scripts/restore.sh backups/vh-mongodb-20261230T120000Z.archive.gz
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

ARCHIVE="${1:-}"
if [ -z "$ARCHIVE" ] || [ ! -f "$ARCHIVE" ]; then
  echo "Usage: $0 <path-to-vh-mongodb-archive.gz>"
  exit 1
fi

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

read -r -p "This will restore '${ARCHIVE}' into database '${MONGO_DB_NAME:-vh_platform}'. Type YES to continue: " CONFIRM
if [ "$CONFIRM" != "YES" ]; then
  echo "Aborted."
  exit 0
fi

echo "Restoring archive..."
docker exec -i vh-mongodb mongorestore \
  --username "${MONGO_ROOT_USER:?MONGO_ROOT_USER required}" \
  --password "${MONGO_ROOT_PASSWORD:?MONGO_ROOT_PASSWORD required}" \
  --authenticationDatabase admin \
  --archive \
  --gzip \
  --drop < "$ARCHIVE"

echo "Restore complete."
