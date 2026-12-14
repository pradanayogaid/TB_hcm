#!/bin/bash
# Jalankan dari ~/Project/HRD_Tekber/frontend (folder berisi salary_wiring.js). Pasang SETELAH leave_wiring dan timesheet_wiring.
set -e
F=public/assets/app.js
[ -f salary_wiring.js ] || { echo "salary_wiring.js tidak ada di folder ini"; exit 1; }
grep -q "function syncTimesheets" $F || { echo "timesheet_wiring belum terpasang"; exit 1; }
grep -q "function syncSalary" $F && { echo "Sudah terpasang, batal."; exit 1; }
grep -q "if (cmd.startsWith('tw-')) return tsAct" $F || { echo "Titik sisip act() tidak ditemukan"; exit 1; }
grep -q "syncTimesheets().then(render)" $F || { echo "Titik sisip go() tidak ditemukan"; exit 1; }
cp $F $F.bak-sal
sed -i "/syncTimesheets().then(render).catch(err => toast(err.message));/a\\\\  if (/^(salary-|payslips|report-payroll)/.test(id)) syncSalary().then(render).catch(err => toast(err.message));" $F
sed -i "/if (cmd.startsWith('tw-')) return tsAct(cmd.slice(3), x);/a\\\\  if (cmd.startsWith('sw-')) return salAct(cmd.slice(3), x);" $F
# dashboard dan ESS: periode tidak lagi hardcode
if grep -q "payrollTotals('Desember 2026')" $F; then sed -i "s/payrollTotals('Desember 2026')/payrollTotals(salDashPeriod())/" $F; else echo "Peringatan: payrollTotals('Desember 2026') tidak ditemukan (dilewati)"; fi
if grep -q "kpi('PAYROLL DESEMBER'" $F; then sed -i "s/kpi('PAYROLL DESEMBER'/kpi('PAYROLL ' + salDashPeriod().split(' ')[0].toUpperCase()/" $F; else echo "Peringatan: label KPI payroll tidak ditemukan (dilewati)"; fi
if grep -q "payrollFor(e, 'November 2026')" $F; then sed -i "s/payrollFor(e, 'November 2026')/payrollFor(e, salEssPeriod())/" $F; else echo "Peringatan: payrollFor ESS tidak ditemukan (dilewati)"; fi
cat salary_wiring.js >> $F
if node --check $F 2>/dev/null; then echo "Terpasang. Cadangan: $F.bak-sal"; else echo "Sintaks bermasalah, dikembalikan dari cadangan."; cp $F.bak-sal $F; exit 1; fi
