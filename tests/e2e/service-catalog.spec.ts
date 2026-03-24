import { test, expect } from '@playwright/test';

test.describe('Service catalog', () => {
  test('navigating to /catalog loads or redirects to login', async ({ page }) => {
    const response = await page.goto('/catalog');
    expect(response!.status()).toBeLessThan(500);
    const url = page.url();
    expect(url).toMatch(/\/(catalog|login)/);
  });

  test('catalog page shows heading when accessible', async ({ page }) => {
    await page.goto('/catalog');
    const url = page.url();
    if (url.includes('/catalog')) {
      await expect(page.getByRole('heading', { name: /catalog|service/i })).toBeVisible();
    }
  });

  test('catalog page does not return server error', async ({ page }) => {
    const response = await page.goto('/catalog');
    expect(response!.status()).toBeLessThan(500);
  });
});
