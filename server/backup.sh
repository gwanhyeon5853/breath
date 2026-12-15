#!/usr/bin/env bash
# Daily copy of the BREATH database. Keeps 14 days, which is what the privacy policy promises
# ("backup copies disappear within 14 days"). Do NOT change the 14 without changing the policy text.
#
#   sudo install -m 750 -o breathapi -g breathapi backup.sh /opt/breath/backup.sh
#   sudo -u breathapi crontab -e      →   30 3 * * *  /opt/breath/backup.sh
set -euo pipefail
DB="${BREATH_DB:-/var/lib/breathapi/breath.db}"
DEST="${BREATH_BACKUP_DIR:-/var/lib/breathapi/backups}"
mkdir -p "$DEST"; chmod 700 "$DEST"
OUT="$DEST/breath-$(date +%F).db"
# SQLite's own backup call: a consistent copy even while the server is running.
python3 - "$DB" "$OUT" <<'PY'
import sqlite3, sys
src = sqlite3.connect(sys.argv[1]); dst = sqlite3.connect(sys.argv[2])
src.backup(dst); dst.close(); src.close()
PY
chmod 600 "$OUT"
find "$DEST" -name 'breath-*.db' -mtime +13 -delete
