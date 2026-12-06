import { test, expect } from '@playwright/test';
import { DEMO_PASSWORD, EMAILS, login } from './helpers';

test.describe('admin dashboard', () => {
  test.skip(!DEMO_PASSWORD, 'E2E_DEMO_PASSWORD is not configured');

  test('admin signs in and advances an order status', async ({ page }) => {
    await login(page, EMAILS.admin);

    await page.goto('/admin/orders');
    await expect(page.getByRole('heading', { name: /orders/i }).first()).toBeVisible();

    const row = page.locator('tbody tr').first();
    await expect(row).toBeVisible({ timeout: 30_000 });
    await row.click();

    const next = page
      .getByRole('button', { name: /^(Confirmed|Ready|Collected)$/ })
      .first();
    await expect(next).toBeVisible();
    await next.click();

    await expect(
      page.getByText(/confirmed|ready|collected/i).first()
    ).toBeVisible({ timeout: 30_000 });
  });

  test('staff cannot open the team page', async ({ page }) => {
    await login(page, EMAILS.staff);

    await page.goto('/admin/team');
    await page.waitForLoadState('networkidle');

    await expect(page).not.toHaveURL(/\/admin\/team$/);
    await expect(page.getByRole('heading', { name: /^Team$/i })).toHaveCount(0);
  });
});
