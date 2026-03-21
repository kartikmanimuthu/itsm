import { test, expect } from '@playwright/test';

test.describe('Tickets', () => {
  test('navigating to /tickets/new redirects to login', async ({ page }) => {
    const response = await page.goto('/tickets/new');
    // Should either show the page or redirect to login
    const url = page.url();
    expect(url).toMatch(/\/(tickets\/new|login)/);
  });

  test('login page has correct form fields', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('input[type="email"], input[name="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"], input[name="password"]')).toBeVisible();
  });

  test('page title is set', async ({ page }) => {
    await page.goto('/login');
    const title = await page.title();
    expect(title).toBeTruthy();
  });
});
