# Backend TekBer HCM

Backend menggunakan Laravel 13 dan menyediakan API untuk aplikasi frontend HCM.

## Persyaratan

- PHP 8.3 atau lebih baru.
- Composer.
- PostgreSQL untuk deployment production.
- Ekstensi PHP yang diperlukan Laravel dan driver PostgreSQL (`pdo_pgsql`) jika memakai PostgreSQL.

## Instalasi

Dari root repository:

```bash
cd backend
composer install
cp .env.example .env
```

Atur `.env` sesuai lingkungan server. Untuk PostgreSQL:

```dotenv
APP_ENV=production
APP_DEBUG=false
APP_URL=https://domain-anda.example

DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=nama_database
DB_USERNAME=nama_user
DB_PASSWORD=password_database
```

Sesuaikan konfigurasi session, domain, dan Sanctum dengan domain frontend.

Buat key aplikasi:

```bash
php artisan key:generate
```

## Database

Pastikan database dan akun PostgreSQL sudah dibuat serta dapat diakses aplikasi.

Untuk database baru yang kosong:

```bash
php artisan migrate
```

Sebelum deployment ke database yang sudah berisi data:

1. Buat backup database.
2. Periksa migration yang belum dijalankan.
3. Tinjau dampak migration.
4. Jalankan migrasi melalui prosedur deployment yang disetujui.

Jangan menggunakan `migrate:fresh` pada database berisi data.

Seeder bersifat opsional. Periksa isi seeder sebelum menjalankannya:

```bash
php artisan db:seed
```

## Development

```bash
php artisan serve --host=0.0.0.0 --port=8000
```

Frontend development menggunakan Vite dan meneruskan request `/api` serta `/sanctum` ke backend ini. Vite juga harus listen pada `0.0.0.0` agar dapat dibuka dari perangkat lain di jaringan yang sama.

Tambahkan IP LAN komputer yang menjalankan aplikasi ke `SANCTUM_STATEFUL_DOMAINS` dengan port yang digunakan (misalnya `192.168.x.x:3002` untuk Vite atau `192.168.x.x:8000` jika membuka backend langsung), agar login berbasis cookie berfungsi. Buka `http://<IP-LAN-komputer>:3002` dari perangkat lain; pastikan firewall mengizinkan koneksi ke port 3002.

## Production

- Arahkan document root web server ke direktori `backend/public` untuk request Laravel.
- Gunakan PHP-FPM atau runtime production yang sesuai.
- Pastikan `APP_DEBUG=false`.
- Pastikan direktori `storage` dan `bootstrap/cache` dapat ditulis oleh user layanan web.
- Jangan membuka file `.env` atau direktori internal aplikasi ke publik.
- Atur domain dan session Sanctum agar sesuai dengan frontend.

Untuk pola same-origin, web server harus meneruskan `/api` dan `/sanctum` ke Laravel, sedangkan request halaman dan aset frontend dilayani dari hasil build frontend.

## Pemeriksaan

```bash
php artisan about
php artisan route:list
php artisan test
```

Jangan menganggap keberhasilan test bawaan sebagai pengganti pengujian integrasi aplikasi.
# Broadcast Pengumuman melalui Gmail

Admin mengatur akun pengirim dari menu profil → **Email Broadcast** (`/settings-email`). App Password disimpan terenkripsi di database menggunakan `APP_KEY`; API tidak pernah mengembalikan nilainya. Tombol **Uji koneksi** hanya memeriksa autentikasi SMTP dan tidak mengirim email. Jangan mengganti `APP_KEY` setelah kredensial tersimpan kecuali App Password dimasukkan ulang.

Pengumuman berstatus **Publikasi** dimasukkan ke antrean email satu pesan per karyawan yang dipilih. Jalankan worker agar antrean diproses:

```bash
php artisan queue:work --queue=default
```

Untuk membuat App Password, akun Gmail harus mengaktifkan Verifikasi 2 Langkah. Masukkan App Password, bukan password login Gmail. Pengaturan yang sudah disimpan melalui halaman admin tidak memerlukan perubahan `.env`.

Pastikan `QUEUE_CONNECTION=database` dan migrasi tabel antrean sudah berjalan. Pantau kegagalan dengan `php artisan queue:failed`; pekerjaan gagal dapat dicoba ulang dengan `php artisan queue:retry all`.
