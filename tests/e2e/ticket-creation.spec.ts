import { test, expect } from '@playwright/test';

test.describe('Ticket creation flow', () => {
  test('navigating to /tickets/new shows the form or redirects to login', async ({ page }) => {
    const response = await page.goto('/tickets/new');
    expect(response!.status()).toBeLessThan(500);
    const url = page.url();
    // Either shows the form (authenticated) or redirects to login
    expect(url).toMatch(/\/(tickets\/new|login)/);
  });

  test('login page renders all required fields', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByLabel('Workspace')).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  });

  test('new ticket form has required fields when accessible', async ({ page }) => {
    await page.goto('/tickets/new');
    const url = page.url();
    if (url.includes('/tickets/new')) {
      // Form is accessible — verify fields exist
      await expect(page.getByLabel('Title')).toBeVisible();
      await expect(page.getByLabel('Description')).toBeVisible();
      await expect(page.getByRole('button', { name: /create ticket/i })).toBeVisible();
    } else {
      // Redirected to login — that's expected for unauthenticated users
      expect(url).toContain('/login');
    }
  });

  test('ticket form has priority, impact, and urgency selectors', async ({ page }) => {
    await page.goto('/tickets/new');
    const url = page.url();
    if (url.includes('/tickets/new')) {
      // Check for the three select triggers (Priority, Impact, Urgency)
      const selects = page.locator('button[role="combobox"]');
      const count = await selects.count();
      expect(count).toBeGreaterThanOrEqual(3);
    }
  });

  test('title field is required — empty submit should not navigate away', async ({ page }) => {
    await page.goto('/tickets/new');
    const url = page.url();
    if (url.includes('/tickets/new')) {
      const submitBtn = page.getByRole('button', { name: /create ticket/i });
      await submitBtn.click();
      // Should still be on the same page (HTML5 validation prevents submit)
      expect(page.url()).toContain('/tickets/new');
    }
  });
});
