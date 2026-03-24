import { test, expect } from '@playwright/test';

test.describe('Knowledge base', () => {
  test('navigating to /kb redirects to login when unauthenticated', async ({ page }) => {
    await page.goto('/kb');
    await expect(page).toHaveURL(/login/);
  });

  test('KB page loads without server error', async ({ page }) => {
    const response = await page.goto('/kb');
    expect(response!.status()).toBeLessThan(500);
  });

  test('KB article detail page handles missing ID gracefully', async ({ page }) => {
    const response = await page.goto('/kb/nonexistent-id');
    expect(response!.status()).toBeLessThan(500);
  });

  test('login page has all required fields for KB access', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByLabel('Workspace')).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
  });
});
