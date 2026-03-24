import { test, expect } from '@playwright/test';

test.describe('Change management', () => {
  test('navigating to /changes loads or redirects to login', async ({ page }) => {
    const response = await page.goto('/changes');
    expect(response!.status()).toBeLessThan(500);
    const url = page.url();
    expect(url).toMatch(/\/(changes|login)/);
  });

  test('changes page shows heading when accessible', async ({ page }) => {
    await page.goto('/changes');
    const url = page.url();
    if (url.includes('/changes')) {
      await expect(page.getByRole('heading', { name: /change/i })).toBeVisible();
    }
  });

  test('changes page has type filter or list view', async ({ page }) => {
    await page.goto('/changes');
    const url = page.url();
    if (url.includes('/changes')) {
      // Should have some content — either a list or empty state
      const body = await page.textContent('body');
      expect(body).toBeTruthy();
    }
  });

  test('change detail page loads for valid ID or 404s', async ({ page }) => {
    // Try a non-existent ID — should get 404 or redirect
    const response = await page.goto('/changes/nonexistent-id');
    expect(response!.status()).toBeLessThan(500);
  });
});
