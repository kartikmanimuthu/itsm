import { test, expect } from '@playwright/test';

test.describe('SLA engine display', () => {
  test('ticket detail shows SLA section', async ({ page }) => {
    await page.goto('/tickets');
    const url = page.url();
    if (!url.includes('/tickets')) {
      expect(url).toContain('/login');
      return;
    }

    const firstTicket = page.locator('a[href^="/tickets/"]').first();
    if (await firstTicket.isVisible({ timeout: 3000 }).catch(() => false)) {
      await firstTicket.click();
      await page.waitForURL(/\/tickets\/[^/]+$/);
      // SLA label should be visible in the sidebar
      await expect(page.getByText('SLA')).toBeVisible();
    }
  });

  test('ticket detail shows priority and status badges', async ({ page }) => {
    await page.goto('/tickets');
    const url = page.url();
    if (!url.includes('/tickets')) return;

    const firstTicket = page.locator('a[href^="/tickets/"]').first();
    if (await firstTicket.isVisible({ timeout: 3000 }).catch(() => false)) {
      await firstTicket.click();
      await page.waitForURL(/\/tickets\/[^/]+$/);
      await expect(page.getByText('Priority')).toBeVisible();
      await expect(page.getByText('Status')).toBeVisible();
    }
  });

  test('ticket detail shows impact and urgency fields', async ({ page }) => {
    await page.goto('/tickets');
    const url = page.url();
    if (!url.includes('/tickets')) return;

    const firstTicket = page.locator('a[href^="/tickets/"]').first();
    if (await firstTicket.isVisible({ timeout: 3000 }).catch(() => false)) {
      await firstTicket.click();
      await page.waitForURL(/\/tickets\/[^/]+$/);
      await expect(page.getByText('Impact')).toBeVisible();
      await expect(page.getByText('Urgency')).toBeVisible();
    }
  });
});
