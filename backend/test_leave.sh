#!/bin/bash
# Jalankan dari folder backend saat `php artisan serve` aktif. Password semua akun contoh: password
cd "$(dirname "$0")"
B=http://127.0.0.1:8000
OUT=$(mktemp)
tk() { php artisan tinker --execute="$1" 2>/dev/null | tail -1; }

# bersihkan sisa tes sebelumnya
tk 'App\Models\LeaveRequest::where("reason","Tes otomatis")->delete();' >/dev/null
tk 'App\Models\ApprovalStep::where("approvable_type",App\Models\LeaveRequest::class)->whereNotIn("approvable_id",App\Models\LeaveRequest::pluck("id"))->delete();' >/dev/null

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
echo "== 3. Ajukan hari terlalu banyak, saldo tidak cukup (422)"; req -d "$(body 1 $(date -d "$START + 60 days" +%F) $(date -d "$START + 120 days" +%F))" "$B/api/leaves"
echo "== 4. Andi setujui punya sendiri (403)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/leaves/$ID/decision"
echo "== 5. Andi lihat daftar cuti (200)"; req "$B/api/leaves"

# ---- aturan HCM (tahap B): H-3 dan batas mundur 14 hari DIBUANG; semua libur Aktif mengurangi hari ----
SAT=$(date -d "next saturday + 6 weeks" +%F); SUN=$(date -d "$SAT + 1 day" +%F)
echo "== 5b. Hanya akhir pekan, 0 hari kerja (422 'Tidak ada hari kerja')"; req -d "$(body 1 $SAT $SUN)" "$B/api/leaves"
SOON=$(date -d tomorrow +%F); while [ "$(date -d $SOON +%u)" -gt 5 ]; do SOON=$(date -d "$SOON + 1 day" +%F); done
echo "== 5c. Cuti Tahunan mulai $SOON, kurang dari H-3 (201; aturan H-3 dibuang)"; req -d "$(body 1 $SOON $SOON)" "$B/api/leaves"
echo "== 5d. Kirim pakai kode karyawan + nama jenis gaya HCM (422 bertabrakan dgn 5c = jalur emp/type terbaca)"; req -d "{\"emp\":\"EMP-001\",\"type\":\"Cuti Tahunan\",\"start_date\":\"$SOON\",\"end_date\":\"$SOON\",\"reason\":\"Tes otomatis\"}" "$B/api/leaves"
HD=$(date -d "next monday + 9 weeks" +%F); HD2=$(date -d "$HD + 1 day" +%F)
tk 'App\Models\Holiday::updateOrCreate(["date"=>"'"$HD"'"],["name"=>"Tes otomatis","type"=>"Khusus","status"=>"Aktif"]);' >/dev/null
echo "== 5e. Izin Senin-Selasa dengan Senin libur Khusus Aktif: harus 1 hari (201)"; req -d "$(body 3 $HD $HD2)" "$B/api/leaves"
ID2=$(tk 'echo App\Models\LeaveRequest::where("reason","Tes otomatis")->latest("id")->value("id");')
echo "   hari tersimpan (harus 1): $(tk 'echo App\Models\LeaveRequest::find('"$ID2"')->days;')"
tk 'App\Models\Holiday::where("name","Tes otomatis")->delete();' >/dev/null
echo "== 5f. Bentuk state HCM /api/leaves-hcm (200; harus memuat leaves, balances, leaveTypes, holidays)"; req "$B/api/leaves-hcm"
echo "   kunci: $(grep -o '"leaves"\|"balances"\|"leaveTypes"\|"holidays"' "$OUT" | sort -u | tr '\n' ' ')"
new_user "$mgr"
echo "== 6. Atasan setujui, lanjut ke HRD (204)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/leaves/$ID/decision"
echo "== 7. Status sekarang: harus Menunggu, level 2"; show
new_user rina.wijaya@tekber.co.id
echo "== 8. HRD setujui, final (204)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/leaves/$ID/decision"
echo "== 9. HRD setujui lagi (422 sudah diputuskan)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/leaves/$ID/decision"
echo "== 10. Status akhir: harus Disetujui"; show
new_user andi.pratama@tekber.co.id
echo "== 11. Karyawan biasa tambah jenis cuti (403)"; req -d '{"name":"X","paid":true,"deducts_balance":false,"calendar_days":false,"status":"Aktif"}' "$B/api/leave-types"

echo "tunggu 65 detik (batas login)..."; sleep 65
# ---- mesin approval generik: alur 3 level ----
echo "== 12. Ubah alur Cuti & Izin jadi 3 level (Atasan, HRD, Finance) lewat tinker"
tk 'App\Models\ApprovalFlow::where("type","Cuti & Izin")->update(["level3"=>"Finance"]);' >/dev/null
START2=$(date -d "next monday + 5 weeks" +%F); END2=$(date -d "$START2 + 1 day" +%F)
new_user andi.pratama@tekber.co.id
req -d "$(body 1 $START2 $END2)" "$B/api/leaves" >/dev/null
ID=$(tk 'echo App\Models\LeaveRequest::where("reason","Tes otomatis")->latest("id")->value("id");')
echo "   langkah: $(tk 'echo App\Models\ApprovalStep::where("approvable_id",'"$ID"')->where("approvable_type",App\Models\LeaveRequest::class)->orderBy("level")->get(["level","label","status"])->toJson();')"
new_user "$mgr"; echo "== 13. Atasan setujui (204)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/leaves/$ID/decision"
new_user rina.wijaya@tekber.co.id; echo "== 14. HRD setujui, tapi masih menunggu Finance (204)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/leaves/$ID/decision"
echo "   status harus Menunggu, level 3:"; show
echo "== 15. HRD coba setujui lagi, bukan giliran HRD (403)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/leaves/$ID/decision"
# kembalikan alur & bersihkan
tk 'App\Models\ApprovalFlow::where("type","Cuti & Izin")->update(["level3"=>null]);' >/dev/null
tk 'App\Models\LeaveRequest::where("reason","Tes otomatis")->get()->each->delete();' >/dev/null
tk 'App\Models\ApprovalStep::where("approvable_type",App\Models\LeaveRequest::class)->whereNotIn("approvable_id",App\Models\LeaveRequest::pluck("id"))->delete();' >/dev/null
echo "== selesai: alur dikembalikan jadi 2 level, data uji dihapus"
