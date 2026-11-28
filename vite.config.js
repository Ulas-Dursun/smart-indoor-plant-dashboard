import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  base: globalThis.process?.env?.GITHUB_PAGES === 'true'
    ? '/smart-indoor-plant-dashboard/'
    : '/',
  plugins: [
    react(),
    tailwindcss()
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-firebase': ['firebase/app', 'firebase/database'],
          'vendor-charts': ['recharts'],
          'vendor-ui': ['lucide-react', 'zod']
        }
      }
    }
  }
})
