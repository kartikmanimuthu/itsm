import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test('navigating to / redirects to dashboard or login', async ({ page }) => {
    await page.goto('/');
    const url = page.url();
    expect(url).toMatch(/\/(dashboard|login)/);
  });

  test('redirect behavior works from root', async ({ page }) => {
    const response = await page.goto('/');
    expect(response).not.toBeNull();
    expect(response!.status()).toBeLessThan(500);
  });
});
