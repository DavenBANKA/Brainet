import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Base relative : compatible build servi sous /following/ par Express.
 * Dev : http://localhost:5174 — proxy vers l'API Brainet.
 *
 * Port API : par défaut 5000 (souvent PORT=5000 dans backend/.env).
 * Sinon : fichier following/.env avec VITE_PROXY_TARGET=http://localhost:XXXX
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.VITE_PROXY_TARGET || 'http://localhost:5000';

  return {
    plugins: [react()],
    base: './',
    server: {
      port: 5174,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
