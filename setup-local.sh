#!/usr/bin/env bash
# Setup lokal HCM Tekber: PHP + Composer + SQLite.
# Tanpa Node dan tanpa database server. Hanya untuk mencoba aplikasi.
# Pakai: ./setup-local.sh        (tambahkan --force untuk menimpa .env yang memakai database lain)
set -euo pipefail

cd "$(dirname "$0")/backend"

command -v php >/dev/null      || { echo "PHP belum terpasang."; exit 1; }
command -v composer >/dev/null || { echo "Composer belum terpasang."; exit 1; }

php -r 'exit(version_compare(PHP_VERSION, "8.3.0", ">=") ? 0 : 1);' \
  || { echo "Butuh PHP 8.3 atau lebih baru (terpasang: $(php -r 'echo PHP_VERSION;'))."; exit 1; }

php -m | grep -qi '^pdo_sqlite$' \
  || { echo "Ekstensi PHP pdo_sqlite belum aktif. Debian/Ubuntu: sudo apt install php-sqlite3"; exit 1; }

# Pengaman: jangan menimpa .env yang sudah dipakai untuk database lain
if [ -f .env ] && ! grep -q '^DB_CONNECTION=sqlite' .env && [ "${1:-}" != "--force" ]; then
  echo ".env sudah ada dan memakai database selain SQLite."
  echo "Skrip dihentikan agar konfigurasi Anda tidak tertimpa."
  echo "Jalankan di salinan repo yang baru, atau pakai: ./setup-local.sh --force"
  exit 1
fi

composer install

[ -f .env ] || cp .env.example .env

set_env() {   # set_env KEY VALUE
  if grep -q "^$1=" .env; then
    sed -i.bak "s|^$1=.*|$1=$2|" .env && rm -f .env.bak
  else
    echo "$1=$2" >> .env
  fi
}

set_env APP_ENV local
set_env APP_DEBUG true
set_env APP_URL http://127.0.0.1:8000
set_env DB_CONNECTION sqlite
set_env SESSION_SECURE_COOKIE false

LAN_IP=""
if command -v ip >/dev/null 2>&1; then
  LAN_IP="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for (i = 1; i <= NF; i++) if ($i == "src") {print $(i + 1); exit}}' || true)"
fi
STATEFUL_DOMAINS="localhost:8000,127.0.0.1:8000,localhost:3002,127.0.0.1:3002,localhost:5173,127.0.0.1:5173"
if [ -n "$LAN_IP" ]; then
  STATEFUL_DOMAINS="$STATEFUL_DOMAINS,$LAN_IP:3002,$LAN_IP:8000"
fi
set_env SANCTUM_STATEFUL_DOMAINS "$STATEFUL_DOMAINS"
php artisan config:clear

mkdir -p database
touch database/database.sqlite

grep -q '^APP_KEY=.\+' .env || php artisan key:generate --force

php artisan migrate --seed --force
php artisan db:seed --class=HrisDemoSeeder --force
php artisan storage:link || true

echo
echo "Selesai."
echo "Backend: cd backend && php artisan serve --host=0.0.0.0 --port=8000"
echo "Frontend: cd frontend && npm run dev"
if [ -n "$LAN_IP" ]; then
  echo "Buka frontend dari perangkat satu jaringan: http://$LAN_IP:3002"
else
  echo "Buka frontend dari perangkat satu jaringan: http://<IP-LAN-komputer>:3002"
fi
