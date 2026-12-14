#!/bin/bash
# Jalankan dari ~/Project/HRD_Tekber/frontend (folder yang berisi hcm_static/ hasil unzip).
set -e
[ -d hcm_static ] || { echo "Folder hcm_static tidak ada di sini. Jalankan dari folder frontend."; exit 1; }
[ -f package.json ] && [ -f vite.config.js ] || { echo "Ini bukan folder frontend (package.json/vite.config.js tidak ada)."; exit 1; }
B=backup_pre_static
[ -e "$B" ] && { echo "$B sudah ada. Pindahkan/hapus dulu agar cadangan lama tidak tertimpa."; exit 1; }
mkdir -p "$B"
[ -f index.html ] && cp index.html "$B/index.html"
[ -d src ] && cp -r src "$B/src"
[ -d public/assets ] && cp -r public/assets "$B/assets"
mkdir -p public/assets
cp hcm_static/public/assets/* public/assets/
cp hcm_static/index.html index.html
cat public/assets/boot.js public/assets/app.js public/assets/hcm.js > /tmp/_hcm_static_check.js
if node --check /tmp/_hcm_static_check.js; then
  rm -rf src
  echo "Terpasang. Cadangan lama: $B/ (index.html, src/, assets/)"
  echo "--- Rute login di backend (cek /api/login, /api/logout, /api/me ada) ---"
  grep -n "login\|logout\|'/me'\|\"/me\"\|me'" ../backend/routes/api.php ../backend/routes/web.php 2>/dev/null || echo "(rute tidak terbaca, cek manual)"
else
  echo "Sintaks bermasalah, dikembalikan."
  cp "$B/index.html" index.html
  [ -d "$B/assets" ] && cp "$B/assets/"* public/assets/
  exit 1
fi
