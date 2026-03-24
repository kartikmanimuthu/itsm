import { test, expect } from '@playwright/test';

test.describe('Problem management', () => {
  test('navigating to /problems loads or redirects to login', async ({ page }) => {
    const response = await page.goto('/problems');
    expect(response!.status()).toBeLessThan(500);
    const url = page.url();
    expect(url).toMatch(/\/(problems|login)/);
  });

  test('problems page shows heading when accessible', async ({ page }) => {
    await page.goto('/problems');
    const url = page.url();
    if (url.includes('/problems')) {
      await expect(page.getByRole('heading', { name: /problems/i })).toBeVisible();
    }
  });

  test('KEDB page loads or redirects', async ({ page }) => {
    const response = await page.goto('/problems/kedb');
    expect(response!.status()).toBeLessThan(500);
    const url = page.url();
    expect(url).toMatch(/\/(problems\/kedb|login)/);
  });

  test('KEDB page shows known errors heading when accessible', async ({ page }) => {
    await page.goto('/problems/kedb');
    const url = page.url();
    if (url.includes('/kedb')) {
      await expect(page.getByRole('heading', { name: /known error/i })).toBeVisible();
    }
  });

  test('problems page does not return server error', async ({ page }) => {
    const response = await page.goto('/problems');
    expect(response!.status()).toBeLessThan(500);
  });
});
