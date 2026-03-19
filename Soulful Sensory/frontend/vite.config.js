import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
    plugins: [react()],
    server: {
        port: 3010,
        host: '0.0.0.0',
        allowedHosts: ['soulfulsensorylab.streblainnovations.com', '.streblainnovations.com'],
        proxy: {
            '/api': {
                target: 'http://localhost:3011',
                changeOrigin: true,
            },
        },
    },
});
