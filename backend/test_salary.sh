#!/bin/bash
# Jalankan dari folder backend saat `php artisan serve` aktif. Memakai 3x login (batas throttle 5/menit).
cd "$(dirname "$0")"
B=http://127.0.0.1:8000
OUT=$(mktemp)
tk() { php artisan tinker --execute="$1" 2>/dev/null | tail -1; }
req() {
  T=$(awk '$6=="XSRF-TOKEN"{print $7}' "$J" | sed 's/%3D/=/g')
  code=$(curl -s -o "$OUT" -w "%{http_code}" -c "$J" -b "$J" -H "Origin: http://localhost:5173" -H "Accept: application/json" \
    -H "Content-Type: application/json" -H "X-XSRF-TOKEN: $T" "$@")
  head -c 150 "$OUT"; echo "  [HTTP $code]"
}
login() { J=$(mktemp); curl -s -c "$J" -b "$J" -H "Origin: http://localhost:5173" "$B/sanctum/csrf-cookie" >/dev/null; req -d "{\"email\":\"$1\",\"password\":\"password\"}" "$B/api/login" >/dev/null; echo "$J"; }
cleanup() { tk 'App\Models\PayrollPeriod::where("year",2027)->where("month",1)->delete();' >/dev/null; }
cleanup

JR=$(login rina.wijaya@tekber.co.id); JA=$(login andi.pratama@tekber.co.id); JD=$(login dian.saputra@tekber.co.id)

J=$JR
echo "== 1. HRD lihat data gaji (200)"; req "$B/api/salary"
echo "== 2. HRD buat periode Januari 2027 (201)"; req -d '{"year":2027,"month":1,"pay_date":"2027-01-25"}' "$B/api/payroll-periods"
PID=$(tk 'echo App\Models\PayrollPeriod::where("year",2027)->where("month",1)->value("id");')
echo "== 3. Buat periode yang sama lagi (422)"; req -d '{"year":2027,"month":1,"pay_date":"2027-01-25"}' "$B/api/payroll-periods"
echo "== 4. HRD hitung gaji (200)"; req -X POST "$B/api/payroll-periods/$PID/calculate"
echo "== 5. Hasil Andi (EMP-001): base, gross, deduction, net"
tk 'echo json_encode(App\Models\PayrollItem::where("payroll_period_id",'"$PID"')->where("employee_id",1)->first(["base","gross","deduction","net"])->toArray());'
echo "   baris slip Andi:"; tk 'echo App\Models\PayrollItemLine::where("payroll_item_id",App\Models\PayrollItem::where("payroll_period_id",'"$PID"')->where("employee_id",1)->value("id"))->get(["name","type","amount"])->map(fn($l)=>$l->name.":".$l->type[0].":".$l->amount)->implode(" | ");'

J=$JA
echo "== 6. Karyawan buka data gaji (403)"; req "$B/api/salary"
echo "== 7. Slip Andi sebelum dibayar (200): periode lama saja, Januari 2027 belum ada"; req "$B/api/my-payslips" >/dev/null; echo "   jumlah slip: $(grep -o '"payroll_period_id"' "$OUT" | wc -l)  (harus 2: Okt + Nov)"

J=$JR
echo "== 8. HRD konfirmasi pembayaran (403, bukan tugas HRD)"; req -d "{\"paid_on\":\"$(date +%F)\",\"method\":\"Transfer Bank\",\"reference\":\"TRF-TES\"}" "$B/api/payroll-periods/$PID/payments"

J=$JD
echo "== 9. Finance konfirmasi pembayaran (200)"; req -d "{\"paid_on\":\"$(date +%F)\",\"method\":\"Transfer Bank\",\"reference\":\"TRF-TES\"}" "$B/api/payroll-periods/$PID/payments"
echo "== 10. Finance tambah komponen gaji (403)"; req -d '{"name":"X","type":"Earning","calc":"Tetap","value":1,"taxable":"Ya","status":"Aktif"}' "$B/api/salary-components"

J=$JR
echo "== 11. HRD hitung ulang setelah dibayar (422)"; req -X POST "$B/api/payroll-periods/$PID/calculate"
J=$JA
echo "== 12. Slip Andi setelah dibayar (200)"; req "$B/api/my-payslips" >/dev/null; echo "   jumlah slip: $(grep -o '"payroll_period_id"' "$OUT" | wc -l)  (harus 3)"
echo "== 13. Status periode: harus Dibayar"; tk 'echo App\Models\PayrollPeriod::find('"$PID"')->status;'
cleanup
