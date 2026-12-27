# Deploy HCM pada dua subdomain

Target produksi:

- Frontend React statis: `https://hcm.tekber.co.id`
- Backend Laravel API: `https://apihcm.tekber.co.id`

Keduanya harus memakai HTTPS. Frontend dan API berbagi cookie Sanctum pada domain induk `.tekber.co.id`.

## 1. Buat dua site di CloudPanel

Buat site PHP untuk `apihcm.tekber.co.id` dengan document root ke folder `backend/public` di checkout repo. Buat site static/Reverse Proxy yang menyajikan `frontend/dist` untuk `hcm.tekber.co.id`. Aktifkan SSL untuk keduanya.

Untuk site frontend, arahkan semua path aplikasi React ke `index.html` (Nginx `try_files $uri $uri/ /index.html;`) agar refresh pada route seperti `/direktori-karyawan` tetap membuka SPA. Jangan arahkan document root frontend ke `backend/public`.

## 2. Konfigurasi backend

Di folder `backend`, salin `.env.production.example` menjadi `.env`, lalu isi database PostgreSQL, token integrasi project aktif, `APP_KEY`, dan pengaturan lain. Pastikan bagian domainnya seperti berikut:

```dotenv
APP_URL=https://apihcm.tekber.co.id
FRONTEND_URL=https://hcm.tekber.co.id
SANCTUM_STATEFUL_DOMAINS=hcm.tekber.co.id,apihcm.tekber.co.id
SESSION_DOMAIN=.tekber.co.id
SESSION_SECURE_COOKIE=true
SESSION_SAME_SITE=lax
```

Pertahankan satu `APP_KEY` setelah dibuat. Credential Gmail broadcast dimasukkan lewat menu Pengaturan System setelah admin pertama dibuat.

## 3. Build frontend

Di folder `frontend`, salin `.env.production.example` menjadi `.env.production`. Isinya:

```dotenv
VITE_API_BASE_URL=https://apihcm.tekber.co.id
```

Build aset statis:

```bash
npm ci
npm run build
```

Deploy isi `frontend/dist` ke document root site `hcm.tekber.co.id`. Jika checkout repo berada pada server yang sama dan CloudPanel mengizinkan document root ke folder tersebut, folder build bisa langsung disajikan dari sana.

## 4. Pasang backend

Jalankan dari root checkout repo:

```bash
composer install --working-dir=backend --no-dev --prefer-dist --no-interaction --optimize-autoloader
cd backend
php artisan key:generate # hanya jika APP_KEY belum pernah dibuat
php artisan migrate --force
php artisan storage:link
php artisan optimize:clear
php artisan optimize
```

Script `bash backend/deploy/deploy-production.sh` juga membangun frontend ke `frontend/dist`, menjalankan migrasi, dan mengoptimasi Laravel. Script tidak lagi menyalin frontend ke backend. Site frontend tetap perlu menyajikan hasil build tersebut.

Buat admin pertama dengan prompt password tersembunyi:

```bash
cd backend
php artisan hcm:create-admin
```

## 5. Worker dan scheduler

Pasang `backend/deploy/tekber-hcm-queue.service.example` sebagai systemd service dan ganti user serta path checkout. Aktifkan service. Tambahkan cron Laravel scheduler tiap menit:

```cron
* * * * * cd /path/checkout/backend && /usr/bin/php artisan schedule:run >> /var/log/tekber-hcm-scheduler.log 2>&1
```

## 6. Verifikasi

- `https://apihcm.tekber.co.id/up` mengembalikan HTTP 200.
- `https://apihcm.tekber.co.id/` mengembalikan penanda service API.
- Login di `https://hcm.tekber.co.id` berhasil; request `/api/me` membawa session cookie.
- DevTools tidak menunjukkan error CORS. Response API mengizinkan origin `https://hcm.tekber.co.id` dan credentials.
- Refresh route frontend, buka/unduh dokumen, dan uji broadcast ke penerima kontrol.
- `php artisan migrate:status` semua migrasi berstatus ran, dan worker queue aktif.

Jangan commit `.env`, database credential, Gmail App Password, atau token API ke repo. Pertahankan `APP_DEBUG=false` dan batasi akses database ke host aplikasi.
