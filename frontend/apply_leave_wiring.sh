#!/bin/bash
# Jalankan dari ~/Project/HRD_Tekber/frontend (folder berisi leave_wiring.js)
set -e
F=public/assets/app.js
[ -f leave_wiring.js ] || { echo "leave_wiring.js tidak ada di folder ini"; exit 1; }
grep -q "function syncLeaves" $F && { echo "Sudah terpasang, batal."; exit 1; }
grep -q "if (id.startsWith('attendance-')) syncAttendance" $F || { echo "Titik sisip go() tidak ditemukan"; exit 1; }
grep -q "if (cmd.startsWith('att-')) return attAct" $F || { echo "Titik sisip act() tidak ditemukan"; exit 1; }
cp $F $F.bak
sed -i "/if (id.startsWith('attendance-')) syncAttendance/a\\  if (/^(leave-|report-leave|settings-leave|settings-calendar)/.test(id)) syncLeaves().then(render).catch(err => toast(err.message));" $F
sed -i "/if (cmd.startsWith('att-')) return attAct/a\\  if (cmd.startsWith('lv-')) return leaveAct(cmd.slice(3), x);" $F
cat leave_wiring.js >> $F
if node --check $F 2>/dev/null; then echo "Terpasang. Cadangan: $F.bak"; else echo "Sintaks bermasalah, dikembalikan dari cadangan."; cp $F.bak $F; exit 1; fi
