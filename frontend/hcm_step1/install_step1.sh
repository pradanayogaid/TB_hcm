#!/bin/bash
# Jalankan dari ~/Project/HRD_Tekber/frontend (folder yang berisi hcm_step1/ hasil unzip).
set -e
[ -d hcm_step1 ] || { echo "Folder hcm_step1 tidak ada di sini"; exit 1; }
[ -f src/App.jsx ] && [ -f public/assets/app.js ] || { echo "Jalankan dari folder frontend"; exit 1; }
mkdir -p backup_pre_hcm
cp public/assets/app.js backup_pre_hcm/app.js.wired
cp src/App.jsx backup_pre_hcm/App.jsx
[ -f public/assets/style.css ] && cp public/assets/style.css backup_pre_hcm/style.css
cp hcm_step1/public/assets/* public/assets/
cp hcm_step1/src/App.jsx src/App.jsx
cat public/assets/app.js public/assets/hcm.js > /tmp/_hcm_check.js
if node --check /tmp/_hcm_check.js; then echo "Terpasang. Cadangan lama ada di backup_pre_hcm/"; else
  echo "Sintaks bermasalah, dikembalikan."; cp backup_pre_hcm/app.js.wired public/assets/app.js; cp backup_pre_hcm/App.jsx src/App.jsx; exit 1; fi
