# Frontend TekBer HCM

Frontend menggunakan React 19, Vite 8, dan Tailwind CSS 4.

Frontend berada di folder ini dan mencakup dua bagian:

1. Aplikasi React: login, shell, halaman React, serta integrasi API.
2. Mesin HCM legacy: script dan stylesheet yang dipertahankan untuk menjaga alur dan tampilan modul HCM yang sudah ada.

## Persyaratan

- Node.js 20.19+ atau 22.12+ (syarat Vite 8 pada lockfile).
- npm.

## Instalasi dependency

```bash
npm ci
```

## Development

Pastikan backend Laravel berjalan pada:

```text
http://127.0.0.1:8000
```

Kemudian jalankan frontend:

```bash
npm run dev
```

Vite menggunakan port `3002` dan meneruskan request `/api` serta `/sanctum` ke backend.

## Build

```bash
npm run build
```

Hasil build berada di:

```text
dist/
```

Folder `public/` disalin oleh Vite ke hasil build. Isinya mencakup:

- `assets/`: gambar dan aset publik.
- `legacy/`: mesin HCM dan stylesheet legacy.
- `karir/`: portal karir.

Pastikan aset yang diperlukan tetap tersedia pada hasil build.

## Mesin HCM legacy

Loader berada di `src/legacy/loader.js`.

Urutan pemuatan script legacy merupakan dependensi aplikasi dan harus dipertahankan. Jangan mengganti urutan atau menghapus script tanpa menguji seluruh modul yang menggunakannya.

Portal karir menggunakan aset pada `public/karir/`.

## Production

Jangan menggunakan Vite development server untuk melayani pengguna production.

Sajikan isi `dist/` melalui web server dan teruskan request `/api` serta `/sanctum` ke backend Laravel melalui domain yang sama sesuai konfigurasi deployment.

Periksa juga bahwa halaman `/karir/` dapat diakses setelah build.
