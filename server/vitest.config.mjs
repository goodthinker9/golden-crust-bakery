import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/__tests__/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/__tests__/**', 'src/index.ts'],
    },
    // Isolate tests: each test file gets its own module registry
    isolate: true,
    // Set env vars needed for tests
    env: {
      NODE_ENV: 'test',
      SUPABASE_URL: 'https://placeholder.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'placeholder',
      SUPABASE_ANON_KEY: 'placeholder',
      CORS_ORIGINS: 'http://localhost:5173',
      BAKERY_TZ: 'Europe/London',
    },
  },
});
