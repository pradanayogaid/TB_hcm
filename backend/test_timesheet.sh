#!/bin/bash
# Jalankan dari folder backend saat `php artisan serve` aktif. Password semua akun contoh: password
# Memakai 5 kali login (batas throttle 5/menit). Jika muncul 401 beruntun: tunggu 65 detik lalu ulangi.
cd "$(dirname "$0")"
B=http://127.0.0.1:8000
OUT=$(mktemp)
tk() { php artisan tinker --execute="$1" 2>/dev/null | tail -1; }
clean() {
  tk 'App\Models\Timesheet::where("activity","Tes otomatis")->get()->each->delete(); App\Models\Overtime::where("reason","Tes otomatis")->get()->each->delete();' >/dev/null
  tk 'App\Models\ApprovalStep::whereIn("approvable_type",[App\Models\Timesheet::class,App\Models\Overtime::class])->get()->filter(fn($s)=>!$s->approvable_type::whereKey($s->approvable_id)->exists())->each->delete();' >/dev/null
}
clean
# alur lembur: pastikan level 3 = Finance selama tes, lalu kembalikan nilai asli
L3=$(tk 'echo App\Models\ApprovalFlow::where("type","Lembur")->value("level3");')
tk 'App\Models\ApprovalFlow::where("type","Lembur")->update(["level3"=>"Finance"]);' >/dev/null

mgr=$(tk 'echo App\Models\Employee::find(App\Models\Employee::where("code","EMP-001")->value("manager_id"))->email;')
fin=$(tk 'echo App\Models\User::where("role","finance")->value("email");')
D0=$(date +%F); D1=$(date -d yesterday +%F); D2=$(date -d "2 days ago" +%F); DF=$(date -d "+3 days" +%F)
echo "atasan Andi: $mgr | finance: ${fin:-TIDAK ADA} | hari ini $D0"

req() {
  T=$(awk '$6=="XSRF-TOKEN"{print $7}' "$J" | sed 's/%3D/=/g')
  code=$(curl -s -o "$OUT" -w "%{http_code}" -c "$J" -b "$J" -H "Origin: http://localhost:5173" -H "Accept: application/json" \
    -H "Content-Type: application/json" -H "X-XSRF-TOKEN: $T" "$@")
  head -c 170 "$OUT"; echo "  [HTTP $code]"
}
new_user() { J=$(mktemp); curl -s -c "$J" -b "$J" -H "Origin: http://localhost:5173" "$B/sanctum/csrf-cookie" >/dev/null; req -d "{\"email\":\"$1\",\"password\":\"password\"}" "$B/api/login" >/dev/null; }
tsb() { echo "{\"work_date\":\"$1\",\"type\":\"$2\",\"project\":\"$3\",\"activity\":\"Tes otomatis\",\"hours\":$4}"; }
otb() { echo "{\"work_date\":\"$1\",\"hours\":$2,\"reason\":\"Tes otomatis\"}"; }
steps() { tk 'echo json_encode(App\Models\ApprovalStep::where("approvable_type",'"$1"'::class)->where("approvable_id",'"$2"')->orderBy("level")->get(["level","label","status"])->toArray());'; }
show() { tk 'echo json_encode('"$1"'::find('"$2"',["number","status","current_level","hours"])->toArray());'; }

new_user andi.pratama@tekber.co.id
echo "##### TIMESHEET (alur default: Project Manager -> HRD; PM sementara = HRD)"
echo "== 1. Andi isi timesheet Proyek 8 jam hari ini (201)"; req -d "$(tsb $D0 Proyek PRJ-2026-001 8)" "$B/api/timesheets"
TS=$(tk 'echo App\Models\Timesheet::where("activity","Tes otomatis")->latest("id")->value("id");')
echo "   id: $TS | langkah: $(steps 'App\Models\Timesheet' $TS)"
echo "== 2. Tambah 12 jam, total 20 (201)"; req -d "$(tsb $D0 Harian '' 12)" "$B/api/timesheets"
echo "== 3. Tambah 6 jam, total 26 > 24 (422)"; req -d "$(tsb $D0 Harian '' 6)" "$B/api/timesheets"
echo "== 4. Jam 0.3 tidak valid (422)"; req -d "$(tsb $D1 Harian '' 0.3)" "$B/api/timesheets"
echo "== 5. Jenis Proyek tanpa proyek (422)"; req -d "$(tsb $D1 Proyek '' 2)" "$B/api/timesheets"
echo "== 6. Tanggal masa depan (422)"; req -d "$(tsb $DF Harian '' 2)" "$B/api/timesheets"
echo "== 7. Andi setujui punya sendiri (403)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/timesheets/$TS/decision"
echo "##### LEMBUR (Atasan Langsung -> HRD -> Finance)"
echo "== 8. Andi ajukan lembur 2 jam kemarin (201)"; req -d "$(otb $D1 2)" "$B/api/overtimes"
OT=$(tk 'echo App\Models\Overtime::where("reason","Tes otomatis")->latest("id")->value("id");')
echo "   id: $OT | langkah: $(steps 'App\Models\Overtime' $OT)"
echo "== 9. Tanggal sama lagi (422)"; req -d "$(otb $D1 1)" "$B/api/overtimes"
echo "== 10. 13 jam melebihi batas kewajaran (422)"; req -d "$(otb $D2 13)" "$B/api/overtimes"
echo "== 11. Andi setujui punya sendiri (403)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/overtimes/$OT/decision"
echo "== 12. Ajukan lembur 2 hari lalu lalu batalkan (201, 204, 422)"; req -d "$(otb $D2 1)" "$B/api/overtimes"
OT2=$(tk 'echo App\Models\Overtime::where("reason","Tes otomatis")->latest("id")->value("id");')
req -X PUT "$B/api/overtimes/$OT2/cancel"; req -X PUT "$B/api/overtimes/$OT2/cancel"

new_user "$mgr"
echo "== 13. Atasan setujui timesheet Andi, bukan gilirannya (403)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/timesheets/$TS/decision"
echo "== 14. Atasan setujui lembur, lanjut ke HRD (204)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/overtimes/$OT/decision"

new_user rina.wijaya@tekber.co.id
echo "== 15. HRD setujui timesheet langkah 1 (204), langkah 2 (204)"
req -X PUT -d '{"status":"Disetujui"}' "$B/api/timesheets/$TS/decision"; echo "   sementara: $(show 'App\Models\Timesheet' $TS)"
req -X PUT -d '{"status":"Disetujui"}' "$B/api/timesheets/$TS/decision"; echo "   akhir (harus Disetujui): $(show 'App\Models\Timesheet' $TS)"
echo "== 16. HRD setujui lembur, lanjut ke Finance (204)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/overtimes/$OT/decision"
echo "   harus Menunggu level 3: $(show 'App\Models\Overtime' $OT)"
echo "== 17. HRD coba lagi, bukan giliran HRD (403)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/overtimes/$OT/decision"

if [ -n "$fin" ]; then
  new_user "$fin"
  echo "== 18. Finance setujui lembur, final (204)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/overtimes/$OT/decision"
  echo "   harus Disetujui: $(show 'App\Models\Overtime' $OT)"
  echo "== 19. Finance lihat rekap lembur bulan ini (200, jam Andi >= 2)"; req "$B/api/overtime-recap"
else
  echo "== 18-19. DILEWATI: belum ada akun role finance (buat lewat menu Akun)"
fi

new_user andi.pratama@tekber.co.id
echo "== 20. Karyawan biasa lihat rekap lembur (403)"; req "$B/api/overtime-recap"
echo "== 21. Andi lihat daftar timesheet sendiri (200)"; req "$B/api/timesheets"

clean
if [ -n "$L3" ]; then tk 'App\Models\ApprovalFlow::where("type","Lembur")->update(["level3"=>"'"$L3"'"]);' >/dev/null
else tk 'App\Models\ApprovalFlow::where("type","Lembur")->update(["level3"=>null]);' >/dev/null; fi
echo "== selesai: data uji dihapus, alur Lembur dikembalikan (level 3 semula: ${L3:-kosong})"
