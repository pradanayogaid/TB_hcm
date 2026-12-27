# PERUBAHAN MULAI 24-12-2026

# TekBer ERP (HRIS)

- Backend: Laravel 13, Sanctum (SPA cookie), **PostgreSQL**
- Frontend: React 19, Vite 8, Tailwind 4

## Database: PostgreSQL

Aplikasi ini dikembangkan dan diuji dengan **PostgreSQL**. Pakai PostgreSQL untuk
pengembangan lokal maupun server. Database lain (MySQL, SQLite) belum diuji dan tidak
dijamin berjalan. Server staging sementara memakai MySQL karena PostgreSQL belum
terpasang di sana.

## Prasyarat

- PHP 8.3 atau lebih baru, dengan ekstensi `pdo_pgsql`, `mbstring`, `xml`, `curl`, `zip`,
  `bcmath`, `intl`, `gd`
- Composer 2
- PostgreSQL
- Node.js 20.19+ atau 22.12+ (hanya jika mengubah atau membuild frontend)

Di Debian/Ubuntu: `sudo apt install postgresql php-pgsql`

## Setup lokal

### 1. Buat database PostgreSQL

```bash
sudo -u postgres psql -c "CREATE USER hcm_demo WITH PASSWORD 'ganti-password';"
sudo -u postgres psql -c "CREATE DATABASE hcm_demo OWNER hcm_demo;"
```

### 2. Backend

```bash
cd backend
composer install
cp .env.example .env
```

Ubah (atau tambahkan, dan hapus tanda `#` jika barisnya dikomentari) nilai berikut di `.env`:

```
APP_ENV=local
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=hcm_demo
DB_USERNAME=hcm_demo
DB_PASSWORD=ganti-password

SANCTUM_STATEFUL_DOMAINS=localhost:8000,127.0.0.1:8000,localhost:3002,127.0.0.1:3002,192.168.x.x:3002,192.168.x.x:8000
```

Lalu jalankan:

```bash
php artisan key:generate
php artisan migrate
php artisan db:seed --class=HrisDemoSeeder
php artisan storage:link
php artisan serve --host=0.0.0.0 --port=8000
```

Ganti `192.168.x.x` pada `SANCTUM_STATEFUL_DOMAINS` dengan IP LAN komputer yang menjalankan
aplikasi. Jalankan frontend dengan `npm run dev` dari direktori `frontend`, lalu buka
`http://<IP-LAN-komputer>:3002` dari perangkat lain yang berada di jaringan yang sama.
Vite meneruskan request API dan login ke backend lokal; pastikan firewall mengizinkan port
3002 (dan 8000 jika backend diakses langsung).

Alternatif cepat untuk coba-coba lokal tanpa PostgreSQL: dari root project jalankan
`./setup-local.sh` (memakai SQLite, bukan untuk produksi), lalu jalankan perintah backend
dan frontend di atas.

Akun contoh (password semuanya `password`):

- `rina.wijaya@tekber.co.id`: HRD
- `dian.saputra@tekber.co.id`: Finance
- `budi.santoso@tekber.co.id`: Karyawan
- `andi.pratama@tekber.co.id`: Karyawan

### 3. Frontend (hanya jika mengubah kode frontend)

```bash
cd frontend
npm ci
npm run dev        # http://localhost:3002, proxy /api dan /sanctum ke port 8000; bind 0.0.0.0
npm run build      # hasil build ada di frontend/dist
```

Untuk lokal, `vite.config.js` mem-proxy `/api` dan `/sanctum` ke backend. Untuk produksi, salin `frontend/.env.production.example` menjadi `.env.production`, set `VITE_API_BASE_URL` ke host API, lalu hasil build disajikan sebagai site frontend terpisah. Panduan deployment ada di `backend/deploy/DEPLOYMENT.md`.

## Catatan

- Jangan commit `.env`.
- Integrasi proyek aktif HCM memakai `https://api.tekber.co.id/api/v1/integration/active-projects`; isi `ACTIVE_PROJECTS_API_TOKEN` pada `.env` server. Token tidak disimpan di repo.
- Setelah ada data, jangan ganti `APP_KEY`: kolom terenkripsi tidak bisa dibaca lagi.
- Data contoh hanya di-seed saat `APP_ENV=local`.
- Untuk mengulang database dari awal: `php artisan migrate:fresh` lalu `php artisan db:seed --class=HrisDemoSeeder`.

## Status

Sudah ada: login/logout, role, direktori karyawan, payroll, recruitment, dan manajemen user.
Sebagian halaman frontend masih memakai data dummy sampai data server dimuat.

## CloudPanel staging

- Gunakan branch `hcm-vps`. Untuk production, frontend dan API memiliki virtual host serta document root terpisah; lihat panduan `backend/deploy/DEPLOYMENT.md`.
- Simpan `.env`, `vendor`, `storage`, dan database di VPS; jangan commit token integrasi.
- Pastikan `.env` berisi `ACTIVE_PROJECTS_API_TOKEN`. URL bawaan sudah mengarah ke `https://api.tekber.co.id/api/v1/integration/active-projects`.
- Setelah pull branch, konfigurasi `FRONTEND_URL`, domain cookie Sanctum, dan `VITE_API_BASE_URL` sesuai subdomain.

## Production deployment

Gunakan [backend/deploy/DEPLOYMENT.md](backend/deploy/DEPLOYMENT.md) untuk konfigurasi production, pembuatan admin pertama, deployment script, dan layanan queue worker. Template server production ada di `backend/.env.production.example`; jangan salin `.env` lokal ke server.
