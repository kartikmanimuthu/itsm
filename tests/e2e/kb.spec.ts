import { test, expect } from '@playwright/test';

test.describe('Knowledge Base', () => {
  test('navigating to /kb redirects to login when unauthenticated', async ({ page }) => {
    await page.goto('/kb');
    // Should redirect to login
    await expect(page).toHaveURL(/login/);
  });

  test('login page has correct form fields', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByLabel('Workspace')).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
  });
});
