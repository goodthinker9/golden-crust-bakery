#!/usr/bin/env tsx
/**
 * Capture the portfolio screenshots from a seeded, running app.
 *
 *   npm run dev                       # in one terminal
 *   npm run screenshots               # in another
 *
 * Requires E2E_DEMO_PASSWORD and the demo accounts created by
 * `npm run demo:users`. Override the target with APP_URL.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const APP_URL = process.env.APP_URL ?? 'http://127.0.0.1:5173';
const password = process.env.E2E_DEMO_PASSWORD;
const domain = process.env.DEMO_EMAIL_DOMAIN ?? 'goldencrust.test';
const outDir = path.join(process.cwd(), 'docs', 'screenshots');

if (!password) {
  console.error('✗ E2E_DEMO_PASSWORD is not set');
  process.exit(1);
}

async function signIn(page: import('@playwright/test').Page, email: string) {
  await page.goto(`${APP_URL}/login`);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password!);
  await page.getByRole('button', { name: /^Sign in$/i }).click();
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 30_000 });
}

async function main() {
  await mkdir(outDir, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

  await page.goto(APP_URL);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: path.join(outDir, 'home.png'), fullPage: false });

  await page.goto(`${APP_URL}/menu`);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: path.join(outDir, 'menu.png'), fullPage: false });

  await signIn(page, `customer@${domain}`);
  await page.goto(`${APP_URL}/order`);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: path.join(outDir, 'order-flow.png'), fullPage: false });

  await page.context().clearCookies();
  await page.evaluate(() => window.localStorage.clear());

  await signIn(page, `admin@${domain}`);
  await page.goto(`${APP_URL}/admin`);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: path.join(outDir, 'admin-dashboard.png'), fullPage: false });

  await page.goto(`${APP_URL}/admin/orders`);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: path.join(outDir, 'admin-orders.png'), fullPage: false });

  await browser.close();
  console.log(`✓ Screenshots written to ${outDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
