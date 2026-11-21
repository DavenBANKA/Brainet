import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Chemins relatifs pour la version autonome (VITE_HASH_ROUTER=1).
  base: process.env.VITE_HASH_ROUTER === '1' ? './' : '/',
  server: {
    port: 5174,
  },
})
