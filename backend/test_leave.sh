#!/bin/bash
# Jalankan dari folder backend saat `php artisan serve` aktif. Password semua akun contoh: password
cd "$(dirname "$0")"
B=http://127.0.0.1:8000
OUT=$(mktemp)
tk() { php artisan tinker --execute="$1" 2>/dev/null | tail -1; }

# bersihkan sisa tes sebelumnya
tk 'App\Models\LeaveRequest::where("reason","Tes otomatis")->delete();' >/dev/null

mgr=$(tk 'echo App\Models\Employee::find(App\Models\Employee::where("code","EMP-001")->value("manager_id"))->email;')
START=$(date -d "next monday + 3 weeks" +%F); END=$(date -d "$START + 1 day" +%F)
echo "atasan Andi: $mgr | tanggal uji: $START s/d $END"

req() {
  T=$(awk '$6=="XSRF-TOKEN"{print $7}' "$J" | sed 's/%3D/=/g')
  code=$(curl -s -o "$OUT" -w "%{http_code}" -c "$J" -b "$J" -H "Origin: http://localhost:5173" -H "Accept: application/json" \
    -H "Content-Type: application/json" -H "X-XSRF-TOKEN: $T" "$@")
  head -c 170 "$OUT"; echo "  [HTTP $code]"
}
new_user() { J=$(mktemp); curl -s -c "$J" -b "$J" -H "Origin: http://localhost:5173" "$B/sanctum/csrf-cookie" >/dev/null; req -d "{\"email\":\"$1\",\"password\":\"password\"}" "$B/api/login" >/dev/null; }
body() { echo "{\"leave_type_id\":$1,\"start_date\":\"$2\",\"end_date\":\"$3\",\"reason\":\"Tes otomatis\"}"; }
show() { tk 'echo json_encode(App\Models\LeaveRequest::find('"$ID"',["number","status","current_level","days"])->toArray());'; }

new_user andi.pratama@tekber.co.id
echo "== 1. Andi ajukan Cuti Tahunan 2 hari (201)"; req -d "$(body 1 $START $END)" "$B/api/leaves"
ID=$(tk 'echo App\Models\LeaveRequest::where("reason","Tes otomatis")->latest("id")->value("id");')
echo "   id pengajuan: $ID"
echo "== 2. Ajukan tanggal sama lagi, bertabrakan (422)"; req -d "$(body 1 $START $END)" "$B/api/leaves"
echo "== 3. Ajukan hari terlalu banyak (422)"; req -d "$(body 1 $(date -d "$START + 60 days" +%F) $(date -d "$START + 120 days" +%F))" "$B/api/leaves"
echo "== 4. Andi setujui punya sendiri (403)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/leaves/$ID/decision"
echo "== 5. Andi lihat daftar cuti (200)"; req "$B/api/leaves"

new_user "$mgr"
echo "== 6. Atasan setujui, lanjut ke HRD (204)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/leaves/$ID/decision"
echo "== 7. Status sekarang: harus Menunggu, level 2"; show
new_user rina.wijaya@tekber.co.id
echo "== 8. HRD setujui, final (204)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/leaves/$ID/decision"
echo "== 9. HRD setujui lagi (422 sudah diputuskan)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/leaves/$ID/decision"
echo "== 10. Status akhir: harus Disetujui"; show
new_user andi.pratama@tekber.co.id
echo "== 11. Karyawan biasa tambah jenis cuti (403)"; req -d '{"name":"X","paid":true,"deducts_balance":false,"calendar_days":false,"status":"Aktif"}' "$B/api/leave-types"
