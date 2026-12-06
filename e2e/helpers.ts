import { expect, type Page } from '@playwright/test';

export const DEMO_PASSWORD = process.env.E2E_DEMO_PASSWORD ?? '';
export const EMAILS = {
  customer: process.env.E2E_CUSTOMER_EMAIL ?? 'customer@goldencrust.test',
  staff: process.env.E2E_STAFF_EMAIL ?? 'staff@goldencrust.test',
  admin: process.env.E2E_ADMIN_EMAIL ?? 'admin@goldencrust.test',
};

export async function login(page: Page, email: string, password = DEMO_PASSWORD) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /^Sign in$/i }).click();
  await expect(page).not.toHaveURL(/\/login$/);
}
