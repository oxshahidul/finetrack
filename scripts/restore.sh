#!/usr/bin/env bash
# ============================================================
# FineTrack - restore MongoDB + uploaded files from a backup
# Usage:  bash scripts/restore.sh backups/finetrack-YYYYMMDD-HHMMSS.tar.gz
# WARNING: This REPLACES current data (mongorestore --drop).
# ============================================================
set -euo pipefail
cd "$(dirname "$0")/.."

ARCHIVE="${1:-}"
if [ -z "$ARCHIVE" ]; then
  echo "Usage: bash scripts/restore.sh <backup.tar.gz>"
  echo "Available backups:"
  ls -1 backups/finetrack-*.tar.gz 2>/dev/null || echo "  (none)"
  exit 1
fi
if [ ! -f "$ARCHIVE" ]; then echo "[ERROR] Not found: $ARCHIVE"; exit 1; fi

NAME=$(basename "$ARCHIVE" .tar.gz)
mkdir -p backups
tar -xzf "$ARCHIVE" -C backups
SRC="backups/$NAME"
if [ ! -d "$SRC/mongo" ]; then echo "[ERROR] Backup missing mongo/"; exit 1; fi

echo "[..] Restoring MongoDB (drop existing) ..."
docker exec finetrack-mongo rm -rf /tmp/finetrack-restore
docker cp "$SRC/mongo/." finetrack-mongo:/tmp/finetrack-restore
DUMPDIR=$(docker exec finetrack-mongo sh -c 'ls /tmp/finetrack-restore' | head -1)
docker exec finetrack-mongo mongorestore \
  --uri="mongodb://127.0.0.1:27017/finetrack" \
  --drop "/tmp/finetrack-restore/$DUMPDIR"
docker exec finetrack-mongo rm -rf /tmp/finetrack-restore

echo "[..] Restoring uploaded files ..."
VOLUME="${UPLOADS_VOLUME:-finetrack_backend_uploads}"
docker run --rm \
  -v "$VOLUME:/uploads" \
  -v "$PWD/$SRC/uploads:/src" \
  alpine sh -c "rm -rf /uploads/* && cp -a /src/. /uploads/ 2>/dev/null || true"

rm -rf "$SRC"
echo "[OK] Restore finished from $ARCHIVE. Restart backend: docker compose restart backend"
