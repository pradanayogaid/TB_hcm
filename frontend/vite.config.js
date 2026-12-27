import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readdir, rm } from 'node:fs/promises';
import { resolve, relative } from 'node:path';

export default defineConfig(({ mode }) => {
  // Lokal (dev): pakai backend 127.0.0.1:8000. Production build: dipertahankan
  // https://api.tekber.co.id agar tidak berubah saat di-push ke GitHub.
  // Override dengan env VITE_API_BASE jika diperlukan.
  const backend = process.env.VITE_API_BASE || (mode === 'production' ? 'https://api.tekber.co.id' : 'http://192.168.1.2:8002');

  // Arsip backup tetap berada di public sebagai sumber,
  // tetapi tidak disertakan dalam hasil build production.
  async function removePublicBackupFiles(directory) {
    const entries = await readdir(directory, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = resolve(directory, entry.name);

      if (entry.isDirectory()) {
        await removePublicBackupFiles(fullPath);
        continue;
      }

      if (entry.isFile() && /(?:\.bak(?:-|$)|\.before-)/.test(entry.name)) {
        console.log(`[build] Mengeluarkan arsip: ${relative(resolve('dist'), fullPath)}`);
        await rm(fullPath);
      }
    }
  }

  const excludePublicBackupsPlugin = {
    name: 'exclude-public-backup-files',
    apply: 'build',
    async closeBundle() {
      const outputDir = resolve('dist');
      await removePublicBackupFiles(outputDir);
    },
  };

  const karirRemovedPlugin = {
    name: 'karir-removed',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url || '';
        if (url === '/karir' || url === '/karir/' || url.startsWith('/karir/')) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('404 Not Found: halaman karir telah dipindah ke domain terpisah.');
          return;
        }
        next();
      });
    },
  };

  return {
    plugins: [karirRemovedPlugin, react(), tailwindcss(), excludePublicBackupsPlugin],
    server: {
      host: '0.0.0.0',
      port: 3002,
      strictPort: true,
      proxy: { '/api': backend, '/sanctum': backend, '/assets': backend },
    },
  };
});
