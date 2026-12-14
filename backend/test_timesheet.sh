#!/bin/bash
# TES TAHAP C (timesheet + lembur, aturan HCM). Jalankan dari folder backend saat `php artisan serve` aktif.
# Password semua akun contoh: password. Memakai 5 kali login (batas throttle 5/menit). Jika 401 beruntun: tunggu 65 detik.
cd "$(dirname "$0")"
B=http://127.0.0.1:8000
OUT=$(mktemp)
tk() { php artisan tinker --execute="$1" 2>/dev/null | tail -1; }
clean() {
  tk 'App\Models\Timesheet::where("activity","Tes otomatis")->get()->each->delete(); App\Models\Overtime::where("reason","Tes otomatis")->get()->each->delete(); App\Models\Assignment::where("number","ASG-TESTC")->get()->each->delete();' >/dev/null
  tk 'App\Models\ApprovalStep::whereIn("approvable_type",[App\Models\Timesheet::class,App\Models\Overtime::class])->get()->filter(fn($s)=>!$s->approvable_type::whereKey($s->approvable_id)->exists())->each->delete();' >/dev/null
}
clean
# alur lembur: pastikan level 3 = Finance selama tes, lalu kembalikan nilai asli
L3=$(tk 'echo App\Models\ApprovalFlow::where("type","Lembur")->value("level3");')
tk 'App\Models\ApprovalFlow::where("type","Lembur")->update(["level3"=>"Finance"]);' >/dev/null

mgr=$(tk 'echo App\Models\Employee::find(App\Models\Employee::where("code","EMP-001")->value("manager_id"))->email;')
fin=$(tk 'echo App\Models\User::where("role","finance")->value("email");')
YM=$(date +%Y-%m); DA=$YM-05; DB=$YM-06; DC=$YM-07; DF=$(date -d "+3 days" +%F); DN=2026-11-10
NOW=$(tk 'echo App\Models\PayrollPeriod::where("year",(int)date("Y"))->where("month",(int)date("n"))->value("status");')
NOV=$(tk 'echo App\Models\PayrollPeriod::where("year",2026)->where("month",11)->value("status");')
echo "atasan Andi: $mgr | finance: ${fin:-TIDAK ADA} | periode bulan ini: ${NOW:-belum ada} | Nov 2026: ${NOV:-belum ada}"
case "$NOW" in Dihitung|Dibayar) echo "PERINGATAN: periode bulan ini sudah terkunci, tes pembuatan akan 422. Hentikan dan ulangi di bulan yang masih Draft.";; esac
case "$NOV" in Dihitung|Dibayar) LOCK=1;; *) LOCK=0; echo "CATATAN: Nov 2026 belum terkunci; tes periode terkunci (9, 16, 21) dilewati.";; esac

# penugasan uji: Andi (EMP-001) ditugaskan ke PRJ-2026-001 sepanjang 2026-2027
tk 'App\Models\Assignment::create(["number"=>"ASG-TESTC","employee_id"=>App\Models\Employee::where("code","EMP-001")->value("id"),"project_id"=>App\Models\Project::where("code","PRJ-2026-001")->value("id"),"role"=>"Tes","start_date"=>"2026-01-01","end_date"=>"2027-12-31","status"=>"Aktif"]);' >/dev/null

req() {
  T=$(awk '$6=="XSRF-TOKEN"{print $7}' "$J" | sed 's/%3D/=/g')
  code=$(curl -s -o "$OUT" -w "%{http_code}" -c "$J" -b "$J" -H "Origin: http://localhost:5173" -H "Accept: application/json" \
    -H "Content-Type: application/json" -H "X-XSRF-TOKEN: $T" "$@")
  head -c 170 "$OUT"; echo "  [HTTP $code]"
}
new_user() { J=$(mktemp); curl -s -c "$J" -b "$J" -H "Origin: http://localhost:5173" "$B/sanctum/csrf-cookie" >/dev/null; req -d "{\"email\":\"$1\",\"password\":\"password\"}" "$B/api/login" >/dev/null; }
tsb() { echo "{\"emp\":\"${5:-EMP-001}\",\"work_date\":\"$1\",\"project\":\"$2\",\"activity\":\"Tes otomatis\",\"hours\":$3}"; }
otb() { echo "{\"emp\":\"${4:-EMP-001}\",\"work_date\":\"$1\",\"hours\":$2,\"reason\":\"Tes otomatis\"}"; }
steps() { tk 'echo json_encode(App\Models\ApprovalStep::where("approvable_type",'"$1"'::class)->where("approvable_id",'"$2"')->orderBy("level")->get(["level","label","status"])->toArray());'; }
show() { tk 'echo json_encode('"$1"'::find('"$2"',["number","status","current_level","hours"'"$3"'])->toArray());'; }

new_user andi.pratama@tekber.co.id
echo "##### TIMESHEET (aturan HCM: proyek Aktif, penugasan Aktif kecuali Internal, jam normal <= 8/hari, kunci periode)"
echo "== 1. Andi isi timesheet PRJ-2026-001 8 jam (201, jenis Proyek)"; req -d "$(tsb $DA PRJ-2026-001 8)" "$B/api/timesheets"
TS=$(tk 'echo App\Models\Timesheet::where("activity","Tes otomatis")->latest("id")->value("id");')
echo "   id: $TS | $(show 'App\Models\Timesheet' $TS ',"type","project"') | langkah: $(steps 'App\Models\Timesheet' $TS)"
echo "== 2. Tambah 0,5 jam pada hari yang sama, total 8,5 > 8 (422)"; req -d "$(tsb $DA INT-2026 0.5)" "$B/api/timesheets"
echo "== 3. 9 jam melebihi batas entri (422)"; req -d "$(tsb $DB INT-2026 9)" "$B/api/timesheets"
echo "== 4. 0,3 jam bukan kelipatan 0,5 (422)"; req -d "$(tsb $DB INT-2026 0.3)" "$B/api/timesheets"
echo "== 5. Proyek tidak ada (422 'Proyek tidak aktif.')"; req -d "$(tsb $DB PRJ-XXX 2)" "$B/api/timesheets"
echo "== 6. PRJ-2026-004 tanpa penugasan (422 'belum ditugaskan')"; req -d "$(tsb $DB PRJ-2026-004 2)" "$B/api/timesheets"
echo "== 7. INT-2026 tanpa penugasan, 2 jam (201, jenis Harian)"; req -d "$(tsb $DB INT-2026 2)" "$B/api/timesheets"
TS7=$(tk 'echo App\Models\Timesheet::where("activity","Tes otomatis")->latest("id")->value("id");')
echo "   $(show 'App\Models\Timesheet' $TS7 ',"type","project"')"
echo "== 8. Tanggal masa depan ($DF) diperbolehkan seperti HCM (201)"; req -d "$(tsb $DF INT-2026 1)" "$B/api/timesheets"
if [ "$LOCK" = 1 ]; then echo "== 9. Periode Nov 2026 terkunci (422 'snapshot')"; req -d "$(tsb $DN INT-2026 1)" "$B/api/timesheets"; fi
echo "== 10. Andi setujui punya sendiri (403)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/timesheets/$TS/decision"
echo "== 11. Andi ajukan atas nama EMP-002 (403)"; req -d "$(tsb $DC INT-2026 1 - EMP-002)" "$B/api/timesheets"
echo "##### LEMBUR (aturan HCM: bilangan bulat 1-12, boleh lebih dari satu per tanggal, tanpa cek penugasan)"
echo "== 12. Andi ajukan lembur 2 jam (201)"; req -d "$(otb $DA 2)" "$B/api/overtimes"
OT=$(tk 'echo App\Models\Overtime::where("reason","Tes otomatis")->latest("id")->value("id");')
echo "   id: $OT | langkah: $(steps 'App\Models\Overtime' $OT)"
echo "== 13. Tanggal sama lagi 1 jam, HCM mengizinkan (201)"; req -d "$(otb $DA 1)" "$B/api/overtimes"
echo "== 14. 2,5 jam bukan bilangan bulat (422)"; req -d "$(otb $DB 2.5)" "$B/api/overtimes"
echo "== 15. 13 jam dan 0 jam di luar 1-12 (422, 422)"; req -d "$(otb $DB 13)" "$B/api/overtimes"; req -d "$(otb $DB 0)" "$B/api/overtimes"
if [ "$LOCK" = 1 ]; then
  echo "== 16. Lembur di periode terkunci tetap boleh diajukan seperti HCM (201)"; req -d "$(otb $DN 3)" "$B/api/overtimes"
  OTN=$(tk 'echo App\Models\Overtime::where("reason","Tes otomatis")->latest("id")->value("id");')
fi
echo "== 17. Andi setujui lembur sendiri (403)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/overtimes/$OT/decision"
echo "== 18. Andi baca data bentuk HCM (200, kunci timesheets, overtimes, emp kode)"; req "$B/api/timesheets-hcm"

new_user "$mgr"
echo "##### ALUR PERSETUJUAN"
echo "== 19. Atasan setujui timesheet Andi, bukan gilirannya (403)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/timesheets/$TS/decision"
echo "== 20. Atasan setujui lembur, lanjut ke HRD (204)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/overtimes/$OT/decision"

new_user rina.wijaya@tekber.co.id
echo "== 21. HRD ajukan timesheet untuk EMP-001 lewat kode emp (201)"; req -d "$(tsb $DC INT-2026 1)" "$B/api/timesheets"
echo "== 22. HRD setujui timesheet langkah 1 (204), langkah 2 (204)"
req -X PUT -d '{"status":"Disetujui"}' "$B/api/timesheets/$TS/decision"; echo "   sementara: $(show 'App\Models\Timesheet' $TS)"
req -X PUT -d '{"status":"Disetujui"}' "$B/api/timesheets/$TS/decision"; echo "   akhir (harus Disetujui): $(show 'App\Models\Timesheet' $TS)"
echo "== 23. HRD setujui lembur, lanjut ke Finance (204)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/overtimes/$OT/decision"
echo "   harus Menunggu level 3: $(show 'App\Models\Overtime' $OT)"
if [ "$LOCK" = 1 ]; then echo "== 24. HRD putuskan lembur di periode terkunci (422 'terkunci')"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/overtimes/$OTN/decision"; fi
echo "== 25. HRD baca data bentuk HCM (200)"; req "$B/api/timesheets-hcm"

if [ -n "$fin" ]; then
  new_user "$fin"
  echo "== 26. Finance setujui lembur, final (204)"; req -X PUT -d '{"status":"Disetujui"}' "$B/api/overtimes/$OT/decision"
  echo "   harus Disetujui: $(show 'App\Models\Overtime' $OT)"
  echo "== 27. Finance lihat rekap lembur (200)"; req "$B/api/overtime-recap"
else
  echo "== 26-27. DILEWATI: belum ada akun role finance (buat lewat menu Akun)"
fi

new_user andi.pratama@tekber.co.id
echo "== 28. Karyawan biasa lihat rekap lembur (403)"; req "$B/api/overtime-recap"

clean
if [ -n "$L3" ]; then tk 'App\Models\ApprovalFlow::where("type","Lembur")->update(["level3"=>"'"$L3"'"]);' >/dev/null
else tk 'App\Models\ApprovalFlow::where("type","Lembur")->update(["level3"=>null]);' >/dev/null; fi
echo "== selesai: data uji dan penugasan uji dihapus, alur Lembur dikembalikan (level 3 semula: ${L3:-kosong})"
