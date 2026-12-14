#!/bin/bash
# Jalankan dari folder backend saat `php artisan serve` aktif. Memakai 4x login (batas throttle 5/menit).
# Butuh akun role manajemen (password "password"); jika tidak ada, langkah level 3 dilewati.
cd "$(dirname "$0")"
B=http://127.0.0.1:8000
OUT=$(mktemp)
tk() { php artisan tinker --execute="$1" 2>/dev/null | tail -1; }
req() {
  T=$(awk '$6=="XSRF-TOKEN"{print $7}' "$J" | sed 's/%3D/=/g')
  code=$(curl -s -o "$OUT" -w "%{http_code}" -c "$J" -b "$J" -H "Origin: http://localhost:5173" -H "Accept: application/json" \
    -H "Content-Type: application/json" -H "X-XSRF-TOKEN: $T" "$@")
  head -c 160 "$OUT"; echo "  [HTTP $code]"
}
login() { J=$(mktemp); curl -s -c "$J" -b "$J" -H "Origin: http://localhost:5173" "$B/sanctum/csrf-cookie" >/dev/null; req -d "{\"email\":\"$1\",\"password\":\"password\"}" "$B/api/login" >/dev/null; echo "$J"; }
clean() {
  tk 'App\Models\SalaryAdjustment::where("reason","Tes otomatis")->get()->each->delete();' >/dev/null
  tk 'Illuminate\Support\Facades\DB::table("approval_steps")->where("approvable_type",App\Models\SalaryAdjustment::class)->whereNotIn("approvable_id",App\Models\SalaryAdjustment::pluck("id"))->delete();' >/dev/null
  tk 'App\Models\PayrollPeriod::where("year",2027)->where("month",2)->delete();' >/dev/null
}
adj()  { tk 'echo json_encode(App\Models\SalaryAdjustment::find('"$1"',["code","status","current_level","amount"])->toArray());'; }
item() { tk 'echo json_encode(App\Models\PayrollItem::where("payroll_period_id",'"$PID"')->where("employee_id",1)->first(["gross","deduction","net"])->toArray());'; }
lastadj() { tk 'echo App\Models\SalaryAdjustment::where("reason","Tes otomatis")->latest("id")->value("id");'; }
clean

# alur Penggajian dipaksa HRD > Finance > Manajemen selama tes, lalu dikembalikan
ORIG=$(tk 'echo json_encode(App\Models\ApprovalFlow::where("type","Penggajian")->first(["level1","level2","level3","status"])->toArray());')
tk "App\\Models\\ApprovalFlow::where('type','Penggajian')->update(['level1'=>'HRD','level2'=>'Finance','level3'=>'Manajemen','status'=>'Aktif']);" >/dev/null
MG=$(tk 'echo App\Models\User::where("role","manajemen")->value("email");')
NOV=$(tk 'echo App\Models\PayrollPeriod::where("year",2026)->where("month",11)->value("id");')
echo "manajemen: ${MG:-TIDAK ADA} | periode Nov 2026 id: $NOV"

JR=$(login rina.wijaya@tekber.co.id); JA=$(login andi.pratama@tekber.co.id); JD=$(login dian.saputra@tekber.co.id)
[ -n "$MG" ] && JM=$(login "$MG")

J=$JR
echo "== 1. HRD buat periode Februari 2027 (201)"; req -d '{"year":2027,"month":2,"pay_date":"2027-02-25"}' "$B/api/payroll-periods"
PID=$(tk 'echo App\Models\PayrollPeriod::where("year",2027)->where("month",2)->value("id");')
echo "== 2. HRD hitung periode tanpa penyesuaian (200)"; req -X POST "$B/api/payroll-periods/$PID/calculate"
echo "   Andi sebelum: $(item)"
echo "== 3. HRD tambah Uang Lembur +420000 untuk Andi (201)"
req -d "{\"employee_id\":1,\"payroll_period_id\":$PID,\"component\":\"Uang Lembur\",\"amount\":420000,\"reason\":\"Tes otomatis\"}" "$B/api/salary-adjustments"
A1=$(lastadj); echo "   id: $A1 | langkah: $(tk 'echo json_encode(App\Models\ApprovalStep::where("approvable_type",App\Models\SalaryAdjustment::class)->where("approvable_id",'"$A1"')->orderBy("level")->get(["level","label","status"])->toArray());')"
echo "== 4. HRD tambah potongan -150000 untuk Andi (201)"
req -d "{\"employee_id\":1,\"payroll_period_id\":$PID,\"component\":\"Potongan Absensi\",\"amount\":-150000,\"reason\":\"Tes otomatis\"}" "$B/api/salary-adjustments"
A2=$(lastadj)
echo "== 5. Nominal 0 ditolak (422)"; req -d "{\"employee_id\":1,\"payroll_period_id\":$PID,\"component\":\"X\",\"amount\":0,\"reason\":\"Tes otomatis\"}" "$B/api/salary-adjustments"
echo "== 6. Periode November sudah dibayar (422)"; req -d "{\"employee_id\":1,\"payroll_period_id\":$NOV,\"component\":\"X\",\"amount\":1000,\"reason\":\"Tes otomatis\"}" "$B/api/salary-adjustments"

J=$JA
echo "== 7. Karyawan tambah penyesuaian (403)"; req -d "{\"employee_id\":1,\"payroll_period_id\":$PID,\"component\":\"X\",\"amount\":1000,\"reason\":\"Tes otomatis\"}" "$B/api/salary-adjustments"
echo "== 8. Karyawan lihat daftar penyesuaian (403)"; req "$B/api/salary-adjustments"

J=$JR
echo "== 9. HRD lihat daftar (200)"; req "$B/api/salary-adjustments?period=$PID"
echo "== 10. Finance dulu, bukan giliran: HRD setujui langkah 1 (204)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/salary-adjustments/$A1/decision"
echo "   sementara: $(adj $A1)"
echo "== 11. HRD coba lagi, giliran Finance (403)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/salary-adjustments/$A1/decision"
J=$JD
echo "== 12. Finance setujui langkah 2 (204)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/salary-adjustments/$A1/decision"
if [ -n "$MG" ]; then
  J=$JM
  echo "== 13. Manajemen setujui langkah 3, final (204)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/salary-adjustments/$A1/decision"
  echo "   harus Disetujui: $(adj $A1)"
else
  echo "== 13. DILEWATI: belum ada akun role manajemen (buat lewat menu Akun)"
fi

J=$JR
echo "== 14. HRD hitung ulang (200); Andi harus: bruto +420000 dan potongan +0 (potongan -150000 belum disetujui)"; req -X POST "$B/api/payroll-periods/$PID/calculate"
echo "   Andi sesudah: $(item)"
echo "== 15. HRD tolak potongan A2 di langkah 1 (204), status Ditolak"; req -X PUT -d '{"status":"Ditolak","note":"Tes tolak"}' "$B/api/salary-adjustments/$A2/decision"
echo "   $(adj $A2)"
echo "== 16. Ajukan lagi lalu batalkan (201, 204, 422)"
req -d "{\"employee_id\":1,\"payroll_period_id\":$PID,\"component\":\"Bonus\",\"amount\":100000,\"reason\":\"Tes otomatis\"}" "$B/api/salary-adjustments"
A3=$(lastadj); req -X PUT "$B/api/salary-adjustments/$A3/cancel"; req -X PUT "$B/api/salary-adjustments/$A3/cancel"
echo "== 17. Satu penyesuaian dibiarkan Menunggu (201) lalu Finance bayar semua"
req -d "{\"employee_id\":1,\"payroll_period_id\":$PID,\"component\":\"Bonus\",\"amount\":50000,\"reason\":\"Tes otomatis\"}" "$B/api/salary-adjustments"
A4=$(lastadj)
J=$JD
req -d "{\"paid_on\":\"$(date +%F)\",\"method\":\"Transfer Bank\",\"reference\":\"TRF-TES\"}" "$B/api/payroll-periods/$PID/payments"
J=$JR
echo "== 18. Setelah dibayar: putuskan penyesuaian lama (422) dan tambah baru (422)"
req -X PUT -d '{"status":"Disetujui"}' "$B/api/salary-adjustments/$A4/decision"
req -d "{\"employee_id\":1,\"payroll_period_id\":$PID,\"component\":\"X\",\"amount\":1000,\"reason\":\"Tes otomatis\"}" "$B/api/salary-adjustments"

clean
tk "App\\Models\\ApprovalFlow::where('type','Penggajian')->update(json_decode('$ORIG',true));" >/dev/null
echo "== selesai: data uji dihapus, alur Penggajian dikembalikan ($ORIG)"
