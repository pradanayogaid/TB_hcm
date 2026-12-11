TekBer ERP — HRIS & People MVP (Offline)
======================================

DEMO PRESENTASI OFFLINE
-----------------------
Aplikasi ini adalah prototipe HRIS untuk presentasi. Seluruh data adalah
SIMULASI. Tidak ada koneksi internet, server, database, GPS, mesin absensi,
bank, Coretax, atau data pribadi nyata.

CARA MEMBUKA
------------
1. Buka folder ini.
2. Klik dua kali "index.html" (Chrome/Edge/Firefox terbaru).
3. Tidak perlu instalasi, build, Node.js, atau server.
4. Untuk hasil terbaik, gunakan tampilan desktop 1440px. Tampilan juga
   responsif untuk tablet/ponsel.

FITUR YANG ADA (SIMULASI)
-------------------------
- Dashboard HRIS, Dashboard Kehadiran, Dashboard Rekrutmen
- Direktori karyawan, kontrak, dokumen, riwayat kerja, onboarding, offboarding
- Departemen, jabatan, struktur organisasi, job description, hierarki approval
- Absensi hari ini, jadwal/shift, lokasi kerja, koreksi absensi, rekap absensi
- Pengajuan cuti/izin, saldo cuti, jenis cuti, persetujuan cuti, kalender cuti
- Timesheet harian, pengajuan lembur, persetujuan timesheet, rekap lembur
- Komponen gaji, periode payroll, perhitungan gaji, penyesuaian gaji,
  persetujuan gaji, catatan pembayaran, slip gaji, riwayat gaji
- Lowongan kerja, pelamar, tahapan seleksi, riwayat rekrutmen
- Pengumuman, surat peringatan, riwayat kedisiplinan, kebijakan perusahaan
- Laporan karyawan/absensi/cuti/lembur/gaji/rekrutmen (CSV & cetak)
- Pengaturan HR, aturan absensi, kebijakan cuti, kalender kerja, alur approval
- Employee Self Service (pilih karyawan di kanan atas)
- Portal lowongan publik (lamar & cek status lamaran)

INTERAKSI YANG BISA DICOBA
--------------------------
- Tambah karyawan, cuti, lembur, timesheet, koreksi, lowongan, pelamar,
  pengumuman, SP, dan penyesuaian gaji lewat tombol "Tambah/Ajukan/Buka".
- Setujui atau tolak pengajuan cuti/lembur/timesheet/penyesuaian gaji.
- Ubah tahap seleksi pelamar dari modal detail pelamar.
- Proses payroll (status berubah menjadi Dibayar secara simulasi).
- Cari data lewat pencarian tabel atau pencarian global di topbar.
- Ekspor tabel ke CSV, cetak halaman/slip gaji (Print > Save as PDF).
- Ganti tema terang/gelap lewat ikon bulan/matahari.

PENYIMPANAN DATA
----------------
- Data demo disimpan di localStorage browser (key: tekber_hris_offline_demo_v1).
- Perubahan hanya tersimpan di browser yang dipakai.
- Reset data: klik ikon logout (kanan atas) > "Reset Data Demo".
- Tema tersimpan di localStorage (key: tekber_hris_theme).

STRUKTUR FILE
-------------
index.html          Kerangka halaman (sidebar, topbar, area konten)
assets/style.css    Desain sistem, tema terang/gelap, gaya cetak
assets/app.js       Data simulasi, modul, form, modal, aksi, ekspor
assets/logo-tekber.png
assets/logo-mark.png

CATATAN PENTING / BATASAN MVP
-----------------------------
- Tidak ada autentikasi, hak akses, atau audit log nyata.
- Tidak ada unggah file; dokumen hanya metadata simulasi.
- Perhitungan pajak, BPJS, dan lembur adalah estimasi sederhana.
- Tidak ada transfer gaji otomatis atau integrasi bank.
- Tidak ada integrasi mesin absensi/GPS maupun email.
- Portal publik tidak mengirim data ke mana pun.
- Data dapat hilang bila cache/localStorage browser dibersihkan.

ARAH IMPLEMENTASI PRODUKSI
--------------------------
- Backend: Laravel + PostgreSQL (atau setara), REST API, autentikasi & RBAC.
- Modul payroll memerlukan aturan pajak/BPJS resmi dan approval berjenjang.
- Absensi memerlukan integrasi perangkat, validasi lokasi, dan audit log.
- Dokumen memerlukan object storage dan kontrol akses.
- Portal karier memerlukan verifikasi email, unggah CV, dan notifikasi.
- Rekomendasi: mulai dari Employee, Attendance, Leave, lalu Payroll.

Lisensi/atribusi: logo dan merek TekBer digunakan untuk keperluan demo internal.
