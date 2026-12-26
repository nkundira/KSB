#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
LOG_DIR="$HOME/.local/ksb-mariadb/run"
mkdir -p "$LOG_DIR"

"$DIR/start-db.sh"

if curl -s --max-time 2 http://127.0.0.1:4000/api/health >/dev/null 2>&1; then
  echo "KSB API already running on 4000"
  exit 0
fi

setsid nohup node "$DIR/src/start.js" > "$LOG_DIR/backend.log" 2>&1 < /dev/null &

for _ in $(seq 1 20); do
  if curl -s --max-time 2 http://127.0.0.1:4000/api/health >/dev/null 2>&1; then
    echo "KSB API started on 4000"
    exit 0
  fi
  sleep 1
done

echo "Failed to start KSB API; see $LOG_DIR/backend.log" >&2
exit 1
