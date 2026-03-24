import { test, expect } from '@playwright/test';

test.describe('Reports / Dashboard', () => {
  test('navigating to /dashboard loads or redirects to login', async ({ page }) => {
    const response = await page.goto('/dashboard');
    expect(response!.status()).toBeLessThan(500);
    const url = page.url();
    expect(url).toMatch(/\/(dashboard|login)/);
  });

  test('dashboard shows heading when accessible', async ({ page }) => {
    await page.goto('/dashboard');
    const url = page.url();
    if (url.includes('/dashboard')) {
      // Dashboard should have some heading or widget content
      const body = await page.textContent('body');
      expect(body!.length).toBeGreaterThan(0);
    }
  });

  test('root path redirects to dashboard or login', async ({ page }) => {
    await page.goto('/');
    const url = page.url();
    expect(url).toMatch(/\/(dashboard|login)/);
  });

  test('dashboard does not return server error', async ({ page }) => {
    const response = await page.goto('/dashboard');
    expect(response!.status()).toBeLessThan(500);
  });
});
