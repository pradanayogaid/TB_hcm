#!/bin/bash
# Jalankan dari folder backend saat `php artisan serve` aktif. Memakai 2x login.
cd "$(dirname "$0")"
B=http://127.0.0.1:8000
OUT=$(mktemp)
tk() { php artisan tinker --execute="$1" 2>/dev/null | tail -1; }
req() {
  T=$(awk '$6=="XSRF-TOKEN"{print $7}' "$J" | sed 's/%3D/=/g')
  code=$(curl -s -o "$OUT" -w "%{http_code}" -c "$J" -b "$J" -H "Origin: http://localhost:5173" -H "Accept: application/json" \
    -H "Content-Type: application/json" -H "X-XSRF-TOKEN: $T" "$@")
  head -c 120 "$OUT"; echo "  [HTTP $code]"
}
login() { J=$(mktemp); curl -s -c "$J" -b "$J" -H "Origin: http://localhost:5173" "$B/sanctum/csrf-cookie" >/dev/null; req -d "{\"email\":\"$1\",\"password\":\"password\"}" "$B/api/login" >/dev/null; echo "$J"; }
has() { grep -c "$1" "$OUT"; }
clean() {
  tk 'App\Models\Announcement::where("title","Tes otomatis")->get()->each->delete(); App\Models\CompanyPolicy::where("name","like","Tes otomatis%")->get()->each->delete();' >/dev/null
  tk 'App\Models\DisciplineRecord::where("event","Tes otomatis")->get()->each->delete(); App\Models\EmployeeWarning::where("reason","Tes otomatis")->get()->each->delete();' >/dev/null
}
clean
TODAY=$(date +%F); UNTIL=$(date -d "+90 days" +%F); PAST=$(date -d "-5 days" +%F)

JR=$(login rina.wijaya@tekber.co.id); JA=$(login andi.pratama@tekber.co.id)

J=$JR
echo "== 1. HRD buka HR Administration (200)"; req "$B/api/hr-admin"
echo "== 2. HRD buat pengumuman Draft (204)"; req -d '{"title":"Tes otomatis","category":"Umum","status":"Draft","content":"Isi tes"}' "$B/api/announcements"
AID=$(tk 'echo App\Models\Announcement::where("title","Tes otomatis")->value("id");')
J=$JA
echo "== 3. Andi lihat: Draft TIDAK boleh tampil (jumlah 'Tes otomatis' harus 0)"; req "$B/api/hr-admin" >/dev/null; echo "   jumlah: $(has 'Tes otomatis')"
echo "== 4. Andi buat pengumuman (403)"; req -d '{"title":"X","category":"Umum","status":"Draft","content":"x"}' "$B/api/announcements"
J=$JR
echo "== 5. HRD terbitkan pengumuman (204)"; req -X PUT -d '{"title":"Tes otomatis","category":"Umum","status":"Publikasi","content":"Isi tes"}' "$B/api/announcements/$AID"
J=$JA
echo "== 6. Andi lihat: sekarang tampil (jumlah harus 1+)"; req "$B/api/hr-admin" >/dev/null; echo "   jumlah: $(has 'Tes otomatis')"

J=$JR
echo "== 7. HRD terbitkan SP 1 untuk Andi (201)"; req -d "{\"employee_id\":1,\"type\":\"SP 1\",\"issued_on\":\"$TODAY\",\"valid_until\":\"$UNTIL\",\"reason\":\"Tes otomatis\"}" "$B/api/warnings"
WID=$(tk 'echo App\Models\EmployeeWarning::where("reason","Tes otomatis")->value("id");')
echo "== 8. Masa berlaku sebelum tanggal terbit (422)"; req -d "{\"employee_id\":1,\"type\":\"SP 1\",\"issued_on\":\"$TODAY\",\"valid_until\":\"$PAST\",\"reason\":\"Tes otomatis\"}" "$B/api/warnings"
echo "   riwayat disiplin otomatis: $(tk 'echo App\Models\DisciplineRecord::where("warning_id",'"$WID"')->value("action");')  (harus SP 1)"
J=$JA
echo "== 9. Andi hanya melihat SP miliknya: jumlah nomor SP di respons harus 1"; req "$B/api/hr-admin" >/dev/null; echo "   jumlah: $(grep -o '"number":"SP-' "$OUT" | wc -l)"
echo "== 10. Andi terbitkan SP (403)"; req -d "{\"employee_id\":1,\"type\":\"SP 1\",\"issued_on\":\"$TODAY\",\"valid_until\":\"$UNTIL\",\"reason\":\"x\"}" "$B/api/warnings"
J=$JR
echo "== 11. HRD cabut SP (204)"; req -X PUT -d '{"reason":"Tes cabut"}' "$B/api/warnings/$WID/revoke"
echo "== 12. Cabut lagi (422)"; req -X PUT -d '{"reason":"Tes cabut"}' "$B/api/warnings/$WID/revoke"
echo "   status catatan disiplin ikut berubah: $(tk 'echo App\Models\DisciplineRecord::with("warning")->where("warning_id",'"$WID"')->first()->warning->status;')  (harus Dicabut)"

echo "== 13. HRD buat kebijakan status Review (204)"; req -d '{"name":"Tes otomatis kebijakan","category":"Umum","owner":"HRD","content":"v1","status":"Review"}' "$B/api/policies"
PID=$(tk 'echo App\Models\CompanyPolicy::where("name","Tes otomatis kebijakan")->value("id");')
echo "== 14. HRD ubah isi, versi harus naik jadi 2 (204)"; req -X PUT -d '{"name":"Tes otomatis kebijakan","category":"Umum","owner":"HRD","content":"v2","status":"Aktif"}' "$B/api/policies/$PID"
echo "   versi: $(tk 'echo App\Models\CompanyPolicy::find('"$PID"')->version;')"
clean
