import { test, expect } from '@playwright/test';
import { DEMO_PASSWORD, EMAILS, login } from './helpers';

test.describe('pre-order flow', () => {
  test.skip(!DEMO_PASSWORD, 'E2E_DEMO_PASSWORD is not configured');

  test('demo customer can place a pre-order', async ({ page }) => {
    await login(page, EMAILS.customer);

    await page.goto('/order');
    await expect(page.getByText(/Order type/i)).toBeVisible();

    // 1. Branch (the seeded set is constant; the first card is enough).
    const branchButtons = page
      .locator('div.grid')
      .filter({ has: page.locator('p') })
      .getByRole('button');

    await branchButtons.first().click();

    // 2. Date defaults to today; pick the first available time slot.
    const slot = page
      .getByRole('button')
      .filter({ hasText: /^\d{2}:\d{2}$/ })
      .first();

    await expect(slot).toBeVisible();
    await slot.click();
    await page.getByRole('button', { name: /Continue to items/i }).click();

    // 3. Select one item.
    await page.getByRole('button', { name: /^Select / }).first().click();
    await page.getByRole('button', { name: /^Continue\s*→$/ }).click();

    // 4. Details → review → place order.
    await page.getByRole('button', { name: /Review order/i }).click();
    await page.getByRole('button', { name: /Place order/i }).click();

    await expect(page).toHaveURL(/\/order\/confirmation\//, { timeout: 30_000 });
    await expect(page.getByText(/order/i).first()).toBeVisible();
  });
});
