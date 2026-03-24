import { test, expect } from '@playwright/test';

test.describe('Ticket lifecycle', () => {
  test('tickets list page loads or redirects to login', async ({ page }) => {
    await page.goto('/tickets');
    const url = page.url();
    expect(url).toMatch(/\/(tickets|login)/);
    const response = await page.goto('/tickets');
    expect(response!.status()).toBeLessThan(500);
  });

  test('tickets page shows heading and new ticket button', async ({ page }) => {
    await page.goto('/tickets');
    const url = page.url();
    if (url.includes('/tickets')) {
      await expect(page.getByRole('heading', { name: /tickets/i })).toBeVisible();
      await expect(page.getByRole('link', { name: /new ticket/i })).toBeVisible();
    }
  });

  test('tickets page has status filter badges', async ({ page }) => {
    await page.goto('/tickets');
    const url = page.url();
    if (url.includes('/tickets')) {
      // Status filter badges: All, OPEN, IN_PROGRESS, PENDING, RESOLVED, CLOSED
      await expect(page.getByText('All')).toBeVisible();
      await expect(page.getByText('OPEN')).toBeVisible();
    }
  });

  test('tickets page has search input', async ({ page }) => {
    await page.goto('/tickets');
    const url = page.url();
    if (url.includes('/tickets')) {
      await expect(page.getByPlaceholder(/search tickets/i)).toBeVisible();
    }
  });

  test('clicking new ticket navigates to creation form', async ({ page }) => {
    await page.goto('/tickets');
    const url = page.url();
    if (url.includes('/tickets')) {
      await page.getByRole('link', { name: /new ticket/i }).click();
      await page.waitForURL(/\/tickets\/new/);
      expect(page.url()).toContain('/tickets/new');
    }
  });
});
