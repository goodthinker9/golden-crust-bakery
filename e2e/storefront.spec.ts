import { test, expect } from '@playwright/test';

test.describe('storefront', () => {
  test('home page loads with seeded data', async ({ page }) => {
    const products = page.waitForResponse(
      (response) => response.url().includes('/rest/v1/products') && response.ok(),
      { timeout: 30_000 }
    );

    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page).toHaveTitle(/Golden Crust/i);
    await products;

    // Seeded catalogue content reaches the page, not an empty state.
    await expect(page.locator('body')).toContainText(/croissant|sourdough|pastry/i);
  });

  test('menu filters by category', async ({ page }) => {
    await page.goto('/menu');
    await expect(page.getByRole('heading', { name: /Made this\s+morning/i })).toBeVisible();

    const categoryGroup = page.getByRole('group', { name: /filter menu by category/i });
    const pastries = categoryGroup.getByRole('button', { name: /pastries/i });

    await expect(pastries).toBeVisible();
    await pastries.click();
    await expect(pastries).toHaveAttribute('aria-pressed', 'true');

    await expect(page.locator('a[href^="/menu/"]').first()).toBeVisible();
  });
});
