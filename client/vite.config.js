import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Kiểm tra có dùng ngrok không
const isNgrok = process.env.VITE_USE_NGROK === 'true';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: false,
    allowedHosts: [
      'localhost',
      '.ngrok-free.dev',
      '.ngrok.io',
      '.ngrok.app',
    ],
    // Chỉ bật HMR khi KHÔNG dùng ngrok
    hmr: isNgrok ? false : {
      protocol: 'ws',
      host: 'localhost',
      port: 3000,
    },
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
