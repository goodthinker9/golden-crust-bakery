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
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
      },
    },
  },
  // Same-origin API in the production preview too, so the browser never
  // makes a cross-origin request that the API has to allow.
  preview: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
      },
    },
  },
  build: {
    // Warn at 400 kB instead of 500 kB to catch regressions earlier
    chunkSizeWarningLimit: 400,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const n = id.replace(/\\/g, '/');
          if (!n.includes('/node_modules/')) return;

          // Core React — always needed
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(n))
            return 'react';

          // Router — needed on every page
          if (/\/node_modules\/(react-router|react-router-dom|@remix-run\/router)\//.test(n))
            return 'router';

          // Framer Motion — deferred; only loads when animated pages mount
          if (/\/node_modules\/(framer-motion|motion-dom|motion-utils)\//.test(n))
            return 'framer-motion';

          // Supabase — large; split away from initial bundle
          if (n.includes('/node_modules/@supabase/'))
            return 'supabase';

          // TanStack Query — data layer
          if (n.includes('/node_modules/@tanstack/'))
            return 'tanstack-query';

          // react-markdown + remark — only used on journal post pages
          // Lazy-loading the page already defers this, but explicit chunking
          // keeps it out of any shared chunk that might get eagerly loaded.
          if (n.includes('/node_modules/react-markdown') ||
              n.includes('/node_modules/remark') ||
              n.includes('/node_modules/micromark') ||
              n.includes('/node_modules/mdast') ||
              n.includes('/node_modules/unified') ||
              n.includes('/node_modules/vfile') ||
              n.includes('/node_modules/hast') ||
              n.includes('/node_modules/unist'))
            return 'markdown';

          // Zustand — small but isolate it
          if (n.includes('/node_modules/zustand'))
            return 'zustand';

          // Lenis smooth scroll
          if (n.includes('/node_modules/lenis'))
            return 'lenis';

          // react-helmet-async
          if (n.includes('/node_modules/react-helmet-async'))
            return 'helmet';
        },
      },
    },
  },
});
