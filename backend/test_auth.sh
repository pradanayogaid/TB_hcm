#!/bin/bash
# jalankan saat `php artisan serve` aktif
B=http://127.0.0.1:8000
J=$(mktemp)
req() {
  T=$(awk '$6=="XSRF-TOKEN"{print $7}' "$J" | sed 's/%3D/=/g')
  curl -s -c "$J" -b "$J" -H "Origin: http://localhost:5173" -H "Accept: application/json" \
    -H "Content-Type: application/json" -H "X-XSRF-TOKEN: $T" -w "  [HTTP %{http_code}]\n" "$@" | cut -c1-200
}
login() { req "$B/sanctum/csrf-cookie"; req -d "{\"email\":\"$1\",\"password\":\"password\"}" "$B/api/login"; }

echo "== login HRD";        login rina.wijaya@tekber.co.id
echo "== employees (200)";  req "$B/api/employees"
echo "== logout";           req -X POST "$B/api/logout"
echo "== login karyawan";   login andi.pratama@tekber.co.id
echo "== employees (403)";  req "$B/api/employees"
rm -f "$J"
