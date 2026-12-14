#!/bin/bash
# Jalankan dari ~/Project/HRD_Tekber/frontend (folder berisi hradmin_wiring.js). Pasang SETELAH timesheet_wiring.
set -e
F=public/assets/app.js
[ -f hradmin_wiring.js ] || { echo "hradmin_wiring.js tidak ada di folder ini"; exit 1; }
grep -q "function syncTimesheets" $F || { echo "timesheet_wiring belum terpasang"; exit 1; }
grep -q "function syncHrAdmin" $F && { echo "Sudah terpasang, batal."; exit 1; }
grep -q "startsWith('ha-')" $F && { echo "Prefix ha- sudah dipakai, batal."; exit 1; }
cp $F $F.bak-ha
python3 - <<'PY'
import sys
p = 'public/assets/app.js'
s = open(p, encoding='utf8').read()

def after(anchor, add):
    global s
    if s.count(anchor) != 1:
        sys.exit('Titik sisip tidak ditemukan / tidak unik: ' + anchor)
    i = s.index(anchor)
    j = s.index('\n', i)
    s = s[:j + 1] + add + '\n' + s[j + 1:]

after("syncTimesheets().then(render).catch(err => toast(err.message));",
      "  if (/^(announcements|warnings|discipline|policies)$/.test(id)) syncHrAdmin().then(render).catch(err => toast(err.message));")
after("if (cmd.startsWith('tw-')) return tsAct(cmd.slice(3), x);",
      "  if (cmd.startsWith('ha-')) return haAct(cmd.slice(3), x);")
s += '\n' + open('hradmin_wiring.js', encoding='utf8').read()
open(p, 'w', encoding='utf8').write(s)
PY
if node --check $F 2>/dev/null; then echo "Terpasang. Cadangan: $F.bak-ha"; else echo "Sintaks bermasalah, dikembalikan dari cadangan."; cp $F.bak-ha $F; exit 1; fi
