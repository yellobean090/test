import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      }
    }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('three')) return 'vendor-three'
          if (id.includes('node_modules/react') || id.includes('react-router')) return 'vendor-react'
          if (id.includes('axios')) return 'vendor-axios'
        }
      }
    },
    chunkSizeWarningLimit: 600,
  }
})
