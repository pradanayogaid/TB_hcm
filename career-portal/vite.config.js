import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
const page = path => fileURLToPath(new URL(path, import.meta.url));
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  build: {
    rollupOptions: { input: {
      home: page('./beranda.html'),
      jobs: page('./lowongan.html'),
      detail: page('./detail-lowongan.html'),
      login: page('./masuk.html'),
      register: page('./daftar.html'),
      profile: page('./profil.html'),
      applications: page('./lamaran.html')
    } }
  }
});