import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In Docker, backend is at hostname 'backend'; locally at localhost
const apiTarget = process.env.VITE_PROXY_TARGET || 'http://localhost:3071';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3070,
    host: true,
    allowedHosts: ['dev-iris.streblainnovations.com', 'iris.streblainnovations.com'],
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
      '/uploads': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
});
