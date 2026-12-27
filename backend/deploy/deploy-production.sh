#!/usr/bin/env bash
set -Eeuo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BACKEND_DIR="$REPO_ROOT/backend"
FRONTEND_DIR="$REPO_ROOT/frontend"

cd "$BACKEND_DIR"
composer install --no-dev --prefer-dist --no-interaction --optimize-autoloader

cd "$FRONTEND_DIR"
npm ci
npm run build

cd "$BACKEND_DIR"
php artisan down --retry=60 || true
restore_app() { php artisan up || true; }
trap restore_app EXIT

php artisan migrate --force
if [ ! -e "$BACKEND_DIR/public/storage" ] && [ ! -L "$BACKEND_DIR/public/storage" ]; then
  php artisan storage:link
fi
php artisan optimize:clear
php artisan optimize
php artisan queue:restart
php artisan up
trap - EXIT

echo "TekBer HCM backend deployed and frontend built at $FRONTEND_DIR/dist. Check both virtual hosts and the queue worker."
