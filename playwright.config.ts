import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end smoke tests.
 *
 * They run against a real Supabase project that has migrations + seed + demo
 * users applied (see README). CI supplies the credentials as secrets and sets
 * E2E_ENABLED; without them the workflow is skipped.
 */
const PORT = Number(process.env.E2E_API_PORT ?? 4000);

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : [
        {
          command: 'npm run dev --workspace=server',
          url: `http://127.0.0.1:${PORT}/health`,
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
          env: { PORT: String(PORT) },
        },
        {
          command: 'npm run dev --workspace=client -- --host 127.0.0.1',
          url: 'http://127.0.0.1:5173',
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
          env: { VITE_API_URL: `http://127.0.0.1:${PORT}` },
        },
      ],
});
