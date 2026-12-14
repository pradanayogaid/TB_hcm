#!/usr/bin/env bash
# Tes tahap A (workforce). Jalankan dari folder backend, server `php artisan serve` harus hidup.
# Login dibatasi ~5/menit; skrip ini hanya login 2 kali.
BASE=${BASE:-http://127.0.0.1:8000}
ORIGIN=${ORIGIN:-http://localhost:5173}
PASS=0; FAIL=0; CODE=; BODY=
HRD_JAR=$(mktemp); EMP_JAR=$(mktemp)

xsrf() { grep XSRF-TOKEN "$1" | awk '{print $7}' | python3 -c "import sys,urllib.parse;print(urllib.parse.unquote(sys.stdin.read().strip()))"; }

call() { # jar metode path [json]
  local jar=$1 m=$2 path=$3 data=${4:-}
  local args=(-s -b "$jar" -c "$jar" -w $'\n%{http_code}' -X "$m" -H "Origin: $ORIGIN" -H "Referer: $ORIGIN/" \
    -H "Accept: application/json" -H "Content-Type: application/json" -H "X-XSRF-TOKEN: $(xsrf "$jar")")
  [ -n "$data" ] && args+=(-d "$data")
  local out; out=$(curl "${args[@]}" "$BASE$path")
  CODE=${out##*$'\n'}; BODY=${out%$'\n'*}
}

login() { # jar email
  curl -s -c "$1" -o /dev/null -H "Origin: $ORIGIN" -H "Referer: $ORIGIN/" -H "Accept: application/json" "$BASE/sanctum/csrf-cookie"
  call "$1" POST /api/login "{\"email\":\"$2\",\"password\":\"password\"}"
  echo "login $2 -> $CODE"
}

check() { # nama harapan
  if [ "$CODE" = "$2" ]; then PASS=$((PASS+1)); echo "  OK    $1 ($CODE)"
  else FAIL=$((FAIL+1)); echo "  GAGAL $1 (harapan $2, dapat $CODE) $BODY" | cut -c1-300; fi
}
pk() { echo "$BODY" | python3 -c 'import sys,json;print(json.load(sys.stdin)["pk"])'; }

login "$HRD_JAR" rina.wijaya@tekber.co.id
login "$EMP_JAR" andi.pratama@tekber.co.id
echo "== HRD =="
call "$HRD_JAR" GET /api/workforce;                                                  check "workforce terbaca" 200
echo "$BODY" | grep -q 'PRJ-2026-001' || { FAIL=$((FAIL+1)); echo "  GAGAL proyek awal tidak ada"; }

call "$HRD_JAR" POST /api/projects '{"code":"TES-9999","name":"Proyek tes","kind":"Proyek","status":"Aktif"}'; check "buat proyek" 201
call "$HRD_JAR" POST /api/projects '{"code":"TES-9999","name":"Dobel","kind":"Proyek","status":"Aktif"}';      check "kode proyek ganda ditolak" 422

call "$HRD_JAR" POST /api/manpower-requests '{"project":"PRJ-2026-004","role":"TES-OTOMATIS","count":2,"start":"2030-01-05","end":"2030-01-04"}'; check "tanggal mundur ditolak" 422
call "$HRD_JAR" POST /api/manpower-requests '{"project":"PRJ-2026-004","role":"TES-OTOMATIS","count":2,"start":"2030-01-05","end":"2030-01-10","skill":"Cubicle Testing"}'; check "ajukan kebutuhan" 201
MPR=$(pk)
call "$HRD_JAR" PUT "/api/manpower-requests/$MPR/decision" '{"status":"Disetujui"}';  check "setujui kebutuhan" 204
call "$HRD_JAR" PUT "/api/manpower-requests/$MPR/decision" '{"status":"Ditolak"}';    check "putusan ulang ditolak" 422

call "$HRD_JAR" POST /api/assignments '{"emp":"EMP-002","project":"PRJ-2026-004","role":"TES-OTOMATIS","start":"2030-01-05","end":"2030-01-10"}'; check "tambah penugasan" 201
ASG=$(pk)
call "$HRD_JAR" POST /api/assignments '{"emp":"EMP-002","project":"PRJ-2026-001","role":"TES-OTOMATIS","start":"2030-01-08","end":"2030-01-12"}'; check "bentrok penugasan ditolak" 422
call "$HRD_JAR" PUT "/api/assignments/$ASG/finish" '{"date":"2030-02-01"}';          check "selesai di luar rentang ditolak" 422
call "$HRD_JAR" PUT "/api/assignments/$ASG/finish" '{"date":"2030-01-08"}';          check "selesaikan penugasan" 204
call "$HRD_JAR" PUT "/api/assignments/$ASG/finish" '{"date":"2030-01-08"}';          check "selesaikan ulang ditolak" 422
call "$HRD_JAR" POST /api/assignments '{"emp":"EMP-002","project":"PRJ-2026-001","role":"TES-OTOMATIS","start":"2030-01-09","end":"2030-01-12"}'; check "setelah selesai, jadwal bebas lagi" 201

call "$HRD_JAR" POST /api/employee-skills '{"emp":"EMP-002","skill":"Panel Assembly","level":2,"verified":"TES-OTOMATIS"}'; check "tambah kompetensi" 201
SK=$(pk)
call "$HRD_JAR" POST /api/employee-skills '{"emp":"EMP-002","skill":"Panel Assembly","level":3}';  check "kompetensi ganda ditolak" 422
call "$HRD_JAR" POST /api/employee-skills '{"emp":"EMP-002","skill":"Electrical Safety","level":5}'; check "level 5 ditolak" 422
call "$HRD_JAR" PUT "/api/employee-skills/$SK" '{"level":3,"verified":"TES-OTOMATIS"}';            check "ubah level" 200

call "$HRD_JAR" POST /api/certificates '{"emp":"EMP-002","name":"Sertifikat tes","issuer":"TES-OTOMATIS","number":"TES-001","issued":"2026-01-01","expiry":"2026-12-31"}'; check "tambah sertifikat" 201
echo "$BODY" | grep -q '"status":"Akan Berakhir"' || { FAIL=$((FAIL+1)); echo "  GAGAL status sertifikat harus Akan Berakhir"; }
call "$HRD_JAR" POST /api/certificates '{"emp":"EMP-002","name":"Dobel","issuer":"TES-OTOMATIS","number":"TES-001","issued":"2026-01-01"}'; check "nomor+penerbit ganda ditolak" 422
call "$HRD_JAR" POST /api/certificates '{"emp":"EMP-002","name":"Mundur","issuer":"TES-OTOMATIS","number":"TES-002","issued":"2026-05-01","expiry":"2026-04-01"}'; check "expiry sebelum terbit ditolak" 422

call "$HRD_JAR" POST /api/trainings '{"emp":"EMP-002","name":"Pelatihan tes","date":"2026-11-01","provider":"TES-OTOMATIS","hours":4}'; check "tambah pelatihan" 201

echo "== Karyawan =="
call "$EMP_JAR" GET /api/workforce;                                       check "karyawan boleh lihat" 200
call "$EMP_JAR" POST /api/projects '{"code":"TES-8888","name":"x","kind":"Proyek","status":"Aktif"}'; check "karyawan tidak boleh ubah" 403
call "$EMP_JAR" POST /api/assignments '{"emp":"EMP-001","project":"PRJ-2026-001","role":"x","start":"2030-03-01","end":"2030-03-02"}'; check "karyawan tidak boleh menugaskan" 403

echo "== Bersih-bersih data uji =="
php artisan tinker --execute='
use App\Models\{Assignment,ManpowerRequest,EmployeeSkill,Certificate,Training,Project,AuditLog};
$map = [
  Assignment::class => ["role","TES-OTOMATIS"], ManpowerRequest::class => ["role","TES-OTOMATIS"],
  EmployeeSkill::class => ["verification_note","TES-OTOMATIS"], Certificate::class => ["issuer","TES-OTOMATIS"],
  Training::class => ["provider","TES-OTOMATIS"], Project::class => ["code","TES-9999"],
];
foreach ($map as $cls => [$col,$val]) {
  $ids = $cls::where($col,$val)->pluck("id");
  AuditLog::where("subject_type", class_basename($cls))->whereIn("subject_id",$ids)->delete();
  $cls::where($col,$val)->delete();
}
echo "bersih\n";'
rm -f "$HRD_JAR" "$EMP_JAR"
echo; echo "HASIL: $PASS lolos, $FAIL gagal"; [ "$FAIL" = 0 ]
