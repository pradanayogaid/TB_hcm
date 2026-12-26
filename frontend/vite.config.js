import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readdir, rm } from 'node:fs/promises';
import { resolve, relative } from 'node:path';

const backend = 'http://192.168.1.5:8000';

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

const karirPortalPlugin = {
  name: 'karir-portal-route',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const url = req.url || '';
      if (url === '/karir/' || url.startsWith('/karir/?')) {
        req.url = url.replace('/karir/', '/karir/index.html');
      }
      next();
    });
  },
};

export default defineConfig({
  plugins: [karirPortalPlugin, react(), tailwindcss(), excludePublicBackupsPlugin],
  server: {
    host: '0.0.0.0',
    port: 3002,
    strictPort: true,
    proxy: { '/api': backend, '/sanctum': backend, '/assets': backend },
  },
});
