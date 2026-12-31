#!/usr/bin/env bash
set -euo pipefail

# Local development launcher with hot reload (MongoDB + Express + Vite)
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "Starting VH. local development stack..."
if docker compose version >/dev/null 2>&1; then
  docker compose -f docker-compose.dev.yml up --build
elif command -v docker-compose >/dev/null 2>&1; then
  docker-compose -f docker-compose.dev.yml up --build
else
  echo "ERROR: Docker Compose plugin is not installed."
  echo "Run natively instead:"
  echo "  1) Start local mongod"
  echo "  2) npm run dev:backend"
  echo "  3) npm run dev:frontend"
  exit 1
fi
