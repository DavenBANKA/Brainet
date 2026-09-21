import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Migration CRA → Vite. Choix de conception :
//  - Sortie dans `build/` (comme CRA) pour ne pas casser Capacitor (webDir) ni
//    le SERVE_SPA du backend (FRONTEND_BUILD_PATH par défaut = ../frontend/build).
//  - JSX autorisé dans les fichiers .js (héritage CRA) via l'option `include`.
//  - Les variables d'env gardent leurs noms CRA (REACT_APP_*, PUBLIC_URL,
//    NODE_ENV) : elles sont injectées par `define`, donc AUCUN fichier source
//    n'a eu à migrer vers import.meta.env.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const def = (v) => JSON.stringify(v ?? '');

  return {
    plugins: [react({ include: /\.(js|jsx)$/ })],
    server: { port: 3000, open: false },
    build: {
      outDir: 'build',
      sourcemap: false,
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          // Vendors lourds dans des chunks séparés → meilleur cache navigateur
          // (ils changent moins souvent que le code applicatif).
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('firebase') || id.includes('@firebase')) return 'firebase-vendor';
            if (id.includes('recharts') || id.includes('d3-')) return 'charts-vendor';
            if (id.includes('react-dom') || id.includes('react-router') || id.includes('/react/')) {
              return 'react-vendor';
            }
            return undefined;
          },
        },
      },
    },
    // Héritage CRA : du JSX vit dans des fichiers .js. On force esbuild (passes
    // define / pré-bundling) à parser les .js du src comme du JSX.
    esbuild: {
      loader: 'jsx',
      include: /src\/.*\.jsx?$/,
      exclude: [],
    },
    optimizeDeps: {
      esbuildOptions: {
        loader: { '.js': 'jsx' },
      },
    },
    define: {
      'process.env.NODE_ENV': JSON.stringify(mode === 'production' ? 'production' : 'development'),
      'process.env.PUBLIC_URL': JSON.stringify(''),
      'process.env.REACT_APP_API_URL': def(env.REACT_APP_API_URL),
      'process.env.REACT_APP_PUBLIC_URL': def(env.REACT_APP_PUBLIC_URL),
      'process.env.REACT_APP_PUBLIC_SITE_URL': def(env.REACT_APP_PUBLIC_SITE_URL),
      'process.env.REACT_APP_SHARE_OG_BASE': def(env.REACT_APP_SHARE_OG_BASE),
      'process.env.REACT_APP_FIREBASE_VAPID_KEY': def(env.REACT_APP_FIREBASE_VAPID_KEY),
    },
  };
});
