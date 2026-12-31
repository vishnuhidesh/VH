#!/usr/bin/env bash
set -euo pipefail

# Encrypted/compressed MongoDB + uploads backup script for Ubuntu production
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

BACKUP_DIR="${BACKUP_DIR:-$ROOT_DIR/backups}"
mkdir -p "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
ARCHIVE="$BACKUP_DIR/vh-mongodb-${STAMP}.archive.gz"
UPLOADS_ARCHIVE="$BACKUP_DIR/vh-uploads-${STAMP}.tar.gz"

echo "Creating MongoDB archive -> $ARCHIVE"
docker exec vh-mongodb mongodump \
  --username "${MONGO_ROOT_USER:?MONGO_ROOT_USER required}" \
  --password "${MONGO_ROOT_PASSWORD:?MONGO_ROOT_PASSWORD required}" \
  --authenticationDatabase admin \
  --db "${MONGO_DB_NAME:-vh_platform}" \
  --archive \
  --gzip > "$ARCHIVE"

echo "Creating uploads archive -> $UPLOADS_ARCHIVE"
docker run --rm \
  -v vh_uploads_data:/data:ro \
  -v "$BACKUP_DIR":/backup \
  alpine tar -czf "/backup/$(basename "$UPLOADS_ARCHIVE")" -C /data .

# Retain last 14 days of local backups
find "$BACKUP_DIR" -name "vh-*.gz" -type f -mtime +14 -delete

echo "Backup complete:"
ls -lh "$ARCHIVE" "$UPLOADS_ARCHIVE"
