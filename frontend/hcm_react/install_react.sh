#!/bin/bash
# Jalankan dari ~/Project/HRD_Tekber/frontend (folder yang berisi hcm_react/ hasil unzip).
set -e
[ -d hcm_react ] || { echo "Folder hcm_react tidak ada di sini. Jalankan dari folder frontend."; exit 1; }
[ -f package.json ] && [ -f vite.config.js ] || { echo "Ini bukan folder frontend (package.json/vite.config.js tidak ada)."; exit 1; }
B=backup_pre_react
[ -e "$B" ] && { echo "$B sudah ada. Pindahkan/hapus dulu agar cadangan lama tidak tertimpa."; exit 1; }
mkdir -p "$B"
[ -f index.html ] && cp index.html "$B/index.html"
[ -d src ] && cp -r src "$B/src"
[ -d public ] && cp -r public "$B/public"

# pasang
rm -rf src
cp -r hcm_react/src src
cp hcm_react/index.html index.html
mkdir -p public
rm -rf public/legacy
cp -r hcm_react/public/legacy public/legacy
mkdir -p public/assets
cp hcm_react/public/assets/* public/assets/
# skrip HCM lama di public/assets kini ada di public/legacy
rm -f public/assets/app.js public/assets/hcm.js public/assets/boot.js public/assets/style.css

cat public/legacy/app.js public/legacy/hcm.js > /tmp/_hcm_react_check.js
if ! node --check /tmp/_hcm_react_check.js; then
  echo "Sintaks bermasalah, dikembalikan."
  rm -rf src public; cp -r "$B/src" src 2>/dev/null || true; cp -r "$B/public" public; cp "$B/index.html" index.html
  exit 1
fi
echo "Terpasang. Cadangan lama: $B/"
for dep in react react-dom; do
  grep -q "\"$dep\"" package.json || echo "PERINGATAN: $dep tidak ada di package.json -> jalankan: npm i $dep"
done
grep -q "plugin-react" vite.config.js || echo "PERINGATAN: vite.config.js tidak memuat @vitejs/plugin-react (JSX butuh plugin ini)."
echo "--- Rute login di backend ---"
grep -n "login\|logout\|'/me'\|\"/me\"\|me'" ../backend/routes/api.php ../backend/routes/web.php 2>/dev/null || echo "(rute tidak terbaca, cek manual)"
