#!/bin/bash
# Jalankan dari ~/Project/HRD_Tekber/frontend (folder berisi timesheet_wiring.js). Pasang SETELAH leave_wiring.
set -e
F=public/assets/app.js
[ -f timesheet_wiring.js ] || { echo "timesheet_wiring.js tidak ada di folder ini"; exit 1; }
grep -q "function syncLeaves" $F || { echo "leave_wiring belum terpasang"; exit 1; }
grep -q "function syncTimesheets" $F && { echo "Sudah terpasang, batal."; exit 1; }
grep -q "if (cmd.startsWith('lv-')) return leaveAct" $F || { echo "Titik sisip act() tidak ditemukan"; exit 1; }
grep -q "syncLeaves().then(render)" $F || { echo "Titik sisip go() tidak ditemukan"; exit 1; }
cp $F $F.bak-ts
sed -i "/syncLeaves().then(render).catch(err => toast(err.message));/a\\\\  if (/^(timesheet-|overtime-|report-overtime)/.test(id)) syncTimesheets().then(render).catch(err => toast(err.message));" $F
sed -i "/if (cmd.startsWith('lv-')) return leaveAct/a\\\\  if (cmd.startsWith('tw-')) return tsAct(cmd.slice(3), x);" $F
cat timesheet_wiring.js >> $F
if node --check $F 2>/dev/null; then echo "Terpasang. Cadangan: $F.bak-ts"; else echo "Sintaks bermasalah, dikembalikan dari cadangan."; cp $F.bak-ts $F; exit 1; fi
