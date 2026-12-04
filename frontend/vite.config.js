import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Saat development (npm run dev), request /api dan WebSocket /app
// diteruskan ke Nginx api-gateway di Docker (http://localhost:8080).
// Saat production, hasil build (dist/) disajikan langsung oleh Nginx.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8080',
      '/app': { target: 'ws://localhost:8080', ws: true },
    },
  },
})
