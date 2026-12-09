import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalizedId = id.replace(/\\/g, '/');
          if (!normalizedId.includes('/node_modules/')) return;

          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(normalizedId)) {
            return 'react';
          }
          if (/\/node_modules\/(react-router|react-router-dom|@remix-run\/router)\//.test(normalizedId)) {
            return 'router';
          }
          if (/\/node_modules\/(framer-motion|motion-dom|motion-utils)\//.test(normalizedId)) {
            return 'framer-motion';
          }
          if (normalizedId.includes('/node_modules/@supabase/')) return 'supabase';
          if (normalizedId.includes('/node_modules/@tanstack/')) return 'tanstack-query';
        },
      },
    },
  },
});
