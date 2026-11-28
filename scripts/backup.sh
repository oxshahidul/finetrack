#!/usr/bin/env bash
# ============================================================
# FineTrack - backup MongoDB + uploaded files on the VM
# Usage:  bash scripts/backup.sh
# Output: backups/finetrack-YYYYMMDD-HHMMSS.tar.gz
# ============================================================
set -euo pipefail
cd "$(dirname "$0")/.."

STAMP=$(date +%Y%m%d-%H%M%S)
OUT_DIR="backups/finetrack-$STAMP"
mkdir -p "$OUT_DIR"

echo "[..] Dumping MongoDB ..."
docker exec finetrack-mongo mongodump \
  --uri="mongodb://127.0.0.1:27017/finetrack" \
  --out="/tmp/finetrack-dump-$STAMP" >/dev/null
docker cp "finetrack-mongo:/tmp/finetrack-dump-$STAMP" "$OUT_DIR/mongo"
docker exec finetrack-mongo rm -rf "/tmp/finetrack-dump-$STAMP"

echo "[..] Copying uploaded files ..."
VOLUME="${UPLOADS_VOLUME:-finetrack_backend_uploads}"
docker run --rm \
  -v "$VOLUME:/uploads" \
  -v "$PWD/$OUT_DIR:/backup" \
  alpine sh -c "cp -a /uploads/. /backup/uploads/ 2>/dev/null || true"

echo "[..] Compressing ..."
tar -czf "backups/finetrack-$STAMP.tar.gz" -C backups "finetrack-$STAMP"
rm -rf "$OUT_DIR"

echo "[OK] Backup ready: $PWD/backups/finetrack-$STAMP.tar.gz"
echo "[..] Keeping last 10 backups ..."
cd backups
ls -1t finetrack-*.tar.gz 2>/dev/null | tail -n +11 | xargs -r rm -f
