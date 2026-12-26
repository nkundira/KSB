#!/usr/bin/env bash
set -e
DB_DIR="$HOME/.local/ksb-mariadb"
ROOT="$DB_DIR/root/usr"

if "$ROOT/bin/mariadb-admin" --socket="$DB_DIR/run/mysqld.sock" -u root ping >/dev/null 2>&1 \
  && "$ROOT/bin/mariadb" --socket="$DB_DIR/run/mysqld.sock" -u root -e "SELECT 1" >/dev/null 2>&1; then
  echo "KSB MariaDB already running on 127.0.0.1:3306"
  exit 0
fi

mkdir -p "$DB_DIR/run"
setsid nohup "$ROOT/sbin/mariadbd" --no-defaults \
  --basedir="$ROOT" \
  --datadir="$DB_DIR/data" \
  --socket="$DB_DIR/run/mysqld.sock" \
  --pid-file="$DB_DIR/run/mysqld.pid" \
  --port=3306 --bind-address=127.0.0.1 --user="$(whoami)" --skip-name-resolve \
  >> "$DB_DIR/run/server.log" 2>&1 < /dev/null &

for _ in $(seq 1 20); do
  if "$ROOT/bin/mariadb" --socket="$DB_DIR/run/mysqld.sock" -u root -e "SELECT 1" >/dev/null 2>&1; then
    echo "KSB MariaDB started on 127.0.0.1:3306"
    exit 0
  fi
  sleep 1
done

echo "Failed to start KSB MariaDB; see $DB_DIR/run/server.log" >&2
exit 1
