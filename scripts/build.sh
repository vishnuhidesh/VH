#!/usr/bin/env bash
set -euo pipefail

# Build production Docker images locally for verification
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

TAG="${1:-local}"
IMAGE_PREFIX="${GHCR_IMAGE_PREFIX:-vh-platform}"

echo "Building frontend production bundle..."
npm --prefix frontend run build

echo "Building backend Docker image (${IMAGE_PREFIX}/backend:${TAG})..."
docker build -t "${IMAGE_PREFIX}/backend:${TAG}" ./backend

echo "Building frontend Docker image (${IMAGE_PREFIX}/frontend:${TAG})..."
docker build --build-arg VITE_API_BASE_URL=/api/v1 -t "${IMAGE_PREFIX}/frontend:${TAG}" ./frontend

echo "Build complete."
