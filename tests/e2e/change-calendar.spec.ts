import { test, expect } from '@playwright/test';

test.describe('Change calendar', () => {
  test('navigating to /changes/calendar loads or redirects', async ({ page }) => {
    const response = await page.goto('/changes/calendar');
    expect(response!.status()).toBeLessThan(500);
    const url = page.url();
    expect(url).toMatch(/\/(changes\/calendar|login)/);
  });

  test('calendar page shows calendar heading when accessible', async ({ page }) => {
    await page.goto('/changes/calendar');
    const url = page.url();
    if (url.includes('/calendar')) {
      await expect(page.getByRole('heading', { name: /calendar/i })).toBeVisible();
    }
  });

  test('calendar page does not return server error', async ({ page }) => {
    const response = await page.goto('/changes/calendar');
    expect(response!.status()).toBeLessThan(500);
  });
});
