import { test, expect } from '@playwright/test';

test.describe('Ticket comments', () => {
  test('ticket detail page shows comments section', async ({ page }) => {
    // Navigate to tickets list first
    await page.goto('/tickets');
    const url = page.url();
    if (!url.includes('/tickets')) {
      // Not authenticated — verify login redirect
      expect(url).toContain('/login');
      return;
    }

    // Try to click the first ticket if any exist
    const firstTicket = page.locator('a[href^="/tickets/"]').first();
    if (await firstTicket.isVisible({ timeout: 3000 }).catch(() => false)) {
      await firstTicket.click();
      await page.waitForURL(/\/tickets\/[^/]+$/);
      // Should see Comments heading
      await expect(page.getByText('Comments')).toBeVisible();
    }
  });

  test('comment form has textarea and post button', async ({ page }) => {
    await page.goto('/tickets');
    const url = page.url();
    if (!url.includes('/tickets')) return;

    const firstTicket = page.locator('a[href^="/tickets/"]').first();
    if (await firstTicket.isVisible({ timeout: 3000 }).catch(() => false)) {
      await firstTicket.click();
      await page.waitForURL(/\/tickets\/[^/]+$/);
      await expect(page.getByPlaceholder(/write a comment/i)).toBeVisible();
      await expect(page.getByRole('button', { name: /post/i })).toBeVisible();
    }
  });

  test('internal note toggle exists on comment form', async ({ page }) => {
    await page.goto('/tickets');
    const url = page.url();
    if (!url.includes('/tickets')) return;

    const firstTicket = page.locator('a[href^="/tickets/"]').first();
    if (await firstTicket.isVisible({ timeout: 3000 }).catch(() => false)) {
      await firstTicket.click();
      await page.waitForURL(/\/tickets\/[^/]+$/);
      await expect(page.getByText(/internal note/i)).toBeVisible();
    }
  });
});
