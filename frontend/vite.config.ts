import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
// Port harus sama dengan FRONTEND_URL di backend (CORS).
export default defineConfig({ plugins: [react(), tailwindcss()], server: { port: 5173, strictPort: true } })
