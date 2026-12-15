import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const backend = 'http://127.0.0.1:8000';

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
  plugins: [karirPortalPlugin, react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    proxy: { '/api': backend, '/sanctum': backend },
  },
});
