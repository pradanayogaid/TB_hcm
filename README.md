# TekBer ERP (HRIS)

- Backend: Laravel 13, Sanctum (SPA cookie), PostgreSQL
- Frontend: React 19, Vite 8, Tailwind 4

## Setup setelah clone

Backend (siapkan database PostgreSQL dulu):

```bash
cd backend
composer install
cp .env.example .env      # isi DB_* dan SANCTUM_STATEFUL_DOMAINS
php artisan key:generate
php artisan migrate --seed
php artisan serve
```

Frontend (terminal lain):

```bash
cd frontend
npm ci
npm run dev
```

Catatan:
- Jangan commit `.env`.
- Setelah ada data, jangan ganti `APP_KEY`: kolom terenkripsi tidak bisa dibaca lagi.
- Data contoh hanya di-seed saat `APP_ENV=local`.

## Status

Sudah ada: login/logout, role, daftar karyawan (API).
Modul lain di frontend masih memakai data dummy.
