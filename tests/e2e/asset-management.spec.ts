import { test, expect } from '@playwright/test';

test.describe('Asset management', () => {
  test('navigating to /assets loads or redirects to login', async ({ page }) => {
    const response = await page.goto('/assets');
    expect(response!.status()).toBeLessThan(500);
    const url = page.url();
    expect(url).toMatch(/\/(assets|login)/);
  });

  test('assets page shows heading when accessible', async ({ page }) => {
    await page.goto('/assets');
    const url = page.url();
    if (url.includes('/assets')) {
      await expect(page.getByRole('heading', { name: /asset/i })).toBeVisible();
    }
  });

  test('licenses page loads or redirects', async ({ page }) => {
    const response = await page.goto('/assets/licenses');
    expect(response!.status()).toBeLessThan(500);
    const url = page.url();
    expect(url).toMatch(/\/(assets\/licenses|login)/);
  });

  test('licenses page shows heading when accessible', async ({ page }) => {
    await page.goto('/assets/licenses');
    const url = page.url();
    if (url.includes('/licenses')) {
      await expect(page.getByRole('heading', { name: /license/i })).toBeVisible();
    }
  });
});
