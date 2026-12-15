# TekBer ERP — Human Capital Management

Satu repository untuk aplikasi HCM TekBer, terdiri dari:

- `backend/`: Laravel 13, REST API, Laravel Sanctum, dan integrasi database.
- `frontend/`: React 19, Vite 8, Tailwind CSS 4, serta mesin HCM legacy.
- `point.md`: catatan handoff pengembangan, bukan bagian dari runtime aplikasi.

## Persyaratan sistem

Siapkan lingkungan berikut pada server:

- PHP 8.3 atau lebih baru, beserta ekstensi PHP yang dibutuhkan Laravel.
- Composer.
- Node.js dan npm.
- PostgreSQL untuk konfigurasi database production.
- Web server seperti Nginx untuk deployment production.

Periksa versi sebelum instalasi:

```bash
php -v
composer --version
node -v
npm -v
```

## Clone repository

```bash
git clone <URL_REPOSITORY> HRD_Tekber
cd HRD_Tekber
```

## Instalasi backend

```bash
cd backend
composer install
cp .env.example .env
```

Edit `.env` dan sesuaikan setidaknya:

- `APP_ENV`
- `APP_DEBUG`
- `APP_URL`
- `APP_KEY`
- `DB_CONNECTION`
- `DB_HOST`
- `DB_PORT`
- `DB_DATABASE`
- `DB_USERNAME`
- `DB_PASSWORD`
- konfigurasi session dan Sanctum sesuai domain deployment.

Untuk PostgreSQL, gunakan `DB_CONNECTION=pgsql` dan pastikan ekstensi PHP PostgreSQL tersedia.

Buat application key:

```bash
php artisan key:generate
```

Pastikan koneksi database sudah benar sebelum menjalankan migrasi.

Untuk instalasi database baru yang memang disiapkan kosong:

```bash
php artisan migrate
```

Seeder hanya dijalankan jika memang diperlukan dan sudah diperiksa:

```bash
php artisan db:seed
```

Jangan menjalankan migrasi atau seeder secara sembarangan pada database yang sudah berisi data.

## Instalasi frontend

Buka terminal lain:

```bash
cd HRD_Tekber/frontend
npm ci
npm run dev
```

Vite berjalan pada port `5173`. Konfigurasi development saat ini meneruskan `/api` dan `/sanctum` ke backend `http://127.0.0.1:8000`.

Jalankan backend pada terminal terpisah:

```bash
cd HRD_Tekber/backend
php artisan serve --host=127.0.0.1 --port=8000
```

Akses frontend melalui alamat Vite yang ditampilkan di terminal.

## Build frontend

```bash
cd frontend
npm ci
npm run build
```

Hasil build berada di `frontend/dist`.

Build frontend mencakup aplikasi React, aset publik, portal karir, dan file mesin HCM legacy yang digunakan aplikasi.

## Deployment production

Frontend dan backend merupakan dua aplikasi terpisah dalam satu repository.

Untuk production:

1. Sajikan hasil build `frontend/dist` melalui web server.
2. Teruskan request `/api` ke Laravel.
3. Teruskan request `/sanctum` ke Laravel.
4. Pastikan fallback halaman frontend dan path `/karir/` bekerja.
5. Gunakan domain yang sama untuk frontend dan API agar autentikasi cookie Sanctum dapat berjalan sesuai konfigurasi.
6. Jalankan Laravel melalui PHP-FPM atau lingkungan production yang sesuai.

Konfigurasi Nginx harus disesuaikan dengan lokasi instalasi dan socket PHP-FPM server tujuan. Jangan menggunakan Vite development server sebagai web server production.

## Catatan penting

- Jangan commit file `.env`, kredensial, atau application key.
- Jangan mengganti `APP_KEY` pada aplikasi yang sudah memiliki data terenkripsi.
- Backup database sebelum deployment atau migrasi.
- Jangan menjalankan `migrate:fresh` pada database yang berisi data.
- Jangan menghapus atau mengganti mesin HCM legacy tanpa pemeriksaan dependensi.
- Urutan pemuatan script legacy pada `frontend/src/legacy/loader.js` harus dipertahankan.
- `npm ci` menggunakan `frontend/package-lock.json` untuk instalasi dependency yang konsisten.

## Dokumentasi lanjutan

- Backend: [backend/README.md](backend/README.md)
- Frontend: [frontend/README.md](frontend/README.md)
