# Portal Karier Teknologi Berjaya

Portal karier menggunakan React dan Vite. Halaman beranda dan profil memiliki komponen JSX terpisah di `src/pages`; markup asli tiap halaman disimpan pada fragmen bernama sesuai halaman di `src/fragments`.

CSS dan perilaku portal asli dipisahkan ke `src/legacy` agar tampilan, gambar, dan alur rekrutmen tetap sama.

## Menjalankan secara lokal

1. Pastikan Node.js dan npm tersedia.
2. Jalankan `npm install`.
3. Jalankan `npm run dev`.

Endpoint API default adalah `/api/public/recruitment`. Untuk backend pada origin berbeda, atur `data-api-base` pada elemen `<html>`.
