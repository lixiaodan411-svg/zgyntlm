import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api/vote': {
        target: 'http://localhost:3457',
        changeOrigin: true,
      },
    },
  },
})
