#!/usr/bin/env bash
set -euo pipefail

#──────────────────────────────────────────────
# Configuration
#──────────────────────────────────────────────
PORT="${PORT:-4173}"
MODE="${1:-preview}"   # dev | preview | build

#──────────────────────────────────────────────
# Install dependencies if needed
#──────────────────────────────────────────────
if [ ! -d node_modules ]; then
  echo "Installing dependencies..."
  npm ci
fi

case "$MODE" in
  dev)
    echo "Starting dev server on http://localhost:5173"
    npx vite
    ;;
  preview)
    echo "Building for production..."
    npm run build
    echo "Serving on http://localhost:${PORT}"
    npx vite preview --port "$PORT"
    ;;
  build)
    echo "Building for production..."
    npm run build
    echo "Static files ready in dist/"
    ;;
  *)
    echo "Usage: ./start.sh [dev|preview|build]"
    echo "  dev     — Vite dev server with HMR (port 5173)"
    echo "  preview — Production build + local preview (port ${PORT})"
    echo "  build   — Production build only (output in dist/)"
    exit 1
    ;;
esac
