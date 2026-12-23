# Portal Karir React

Frontend React dan Vite. Tidak memerlukan backend PHP portal tersendiri. Data pelamar dan lowongan tetap dilayani API HCM.

## Lokal

~~~sh
pnpm install --frozen-lockfile
pnpm dev
~~~

Vite meneruskan /api ke HCM_DEV_URL di .env. Salin .env.example ke .env dan sesuaikan alamat HCM lokal. Port bawaan Vite 5173. Untuk port 8080 gunakan pnpm dev --port 8080.

## Deployment statis

~~~sh
pnpm build
~~~

Publikasikan isi dist ke web server domain Karir. Edit dist/config.js dan isi HCM_BASE_URL dengan origin HTTPS HCM, misalnya https://hcm.perusahaan.co.id. Jangan sertakan /api pada URL. File config.js dapat diubah setelah build.

HCM perlu mengizinkan origin domain Karir melalui CORS untuk /api/public/recruitment/*, termasuk metode GET, POST, PUT, OPTIONS dan header Authorization, Content-Type, Accept. Endpoint pelamar menggunakan token Bearer. Pastikan endpoint tersebut menerima permintaan token lintas origin tanpa sesi cookie.

Jika HCM tersedia pada origin yang sama melalui reverse proxy /api, HCM_BASE_URL dapat dikosongkan. Gunakan HTTPS pada kedua domain.

## Deployment pada /karir/ di server HCM

Jalankan pnpm build:karir. Salin isi dist ke direktori public/karir pada server HCM, atau ke lokasi statis /karir/ yang dikonfigurasi web server. Pastikan index.html dilayani sebagai directory index dan /karir/assets serta /karir/config.js dapat diakses. API tetap berada di /api/public/recruitment pada origin HCM. URL HCM dapat diatur di config.js.