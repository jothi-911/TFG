import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Plugin to serve .wasm files with correct MIME type in dev mode
    {
      name: 'unity-webgl-headers',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.endsWith('.wasm')) {
            res.setHeader('Content-Type', 'application/wasm');
          }
          if (req.url?.includes('ServiceWorker.js')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            if (req.url.includes('/careercoach/')) {
              res.setHeader('Service-Worker-Allowed', '/careercoach/');
            } else if (req.url.includes('/webgl/')) {
              res.setHeader('Service-Worker-Allowed', '/webgl/');
            }
          }
          next();
        });
      }
    }
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    chunkSizeWarningLimit: 3000,
  },
  server: {
    host: '0.0.0.0',
    allowedHosts: ['tfg.future4next.com'],
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
})

