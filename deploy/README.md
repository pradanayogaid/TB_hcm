# Paket backend HCM untuk VPS

Jalankan di PowerShell dari root repo:

```powershell
.\deploy\prepare-hcm-backend.ps1
```

Untuk mengganti folder paket yang sudah ada, tambahkan `-Force`.

Hasilnya ada di `deploy/hcm-backend`. Folder hasil build tidak masuk Git karena berisi dependency Composer produksi. Paket berisi source Laravel runtime, migrasi, view email/surat, tiga aset untuk dokumen surat, konfigurasi queue, dan `vendor` produksi. File `.env` lokal, seeder data contoh, frontend lama, tes, serta cache dan upload lokal tidak disalin.

Salin **isi** `deploy/hcm-backend` ke folder aplikasi backend di VPS. Arahkan document root `apihcm.tekber.co.id` ke folder `public` di sana. Buat `.env` dari `.env.production.example`, isi database dan token integrasi, lalu set:

```dotenv
APP_URL=https://apihcm.tekber.co.id
FRONTEND_URL=https://hcm.tekber.co.id
SANCTUM_STATEFUL_DOMAINS=hcm.tekber.co.id,apihcm.tekber.co.id
SESSION_DOMAIN=.tekber.co.id
SESSION_SECURE_COOKIE=true
SESSION_SAME_SITE=lax
```

Setelah file disalin dan `.env` diisi, jalankan di VPS:

```bash
php artisan key:generate # hanya untuk instalasi baru tanpa APP_KEY
php artisan migrate --force
php artisan storage:link
php artisan optimize:clear
php artisan optimize
php artisan hcm:create-admin # hanya jika database belum punya admin
```

Pastikan `storage` dan `bootstrap/cache` dapat ditulis oleh user PHP-FPM. Pasang worker queue dari `deploy/tekber-hcm-queue.service.example` dan scheduler cron sesuai panduan `backend/deploy/DEPLOYMENT.md`.

Paket memuat Composer dependency produksi, sehingga server tidak perlu menjalankan `composer install` lagi.
