import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  plugins: [react()],
  server: {
    port: 5174, // Using a different port than main frontend (3000 usually, but dev is often 5173/5174)
    proxy: {
      // Passe par la passerelle Go (:8080), qui proxifie vers le core-api (:5000)
      // et termine nativement le SSE /api/public/signups-stream.
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true
      }
    }
  }
})
