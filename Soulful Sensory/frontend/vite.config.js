import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'fs';
import { resolve } from 'path';
export default defineConfig({
    plugins: [
        react(),
        {
            name: 'favicon-ico-fallback',
            configureServer: function (server) {
                server.middlewares.use(function (req, res, next) {
                    if (req.url === '/favicon.ico') {
                        try {
                            var svg = readFileSync(resolve(__dirname, 'public/favicon.svg'), 'utf-8');
                            res.setHeader('Content-Type', 'image/svg+xml');
                            res.setHeader('Cache-Control', 'public, max-age=86400');
                            res.end(svg);
                        }
                        catch (_a) {
                            next();
                        }
                    }
                    else {
                        next();
                    }
                });
            },
        },
    ],
    server: {
        port: 3010,
        host: '0.0.0.0',
        strictPort: true,
        allowedHosts: ['soulfulsensorylab.streblainnovations.com', '.streblainnovations.com'],
        watch: process.env.VITE_FORCE_POLLING === '1'
            ? { usePolling: true, interval: 300 }
            : undefined,
        proxy: {
            '/api': {
                target: process.env.VITE_DEV_API_PROXY || 'http://127.0.0.1:4000',
                changeOrigin: true,
            },
        },
    },
});
