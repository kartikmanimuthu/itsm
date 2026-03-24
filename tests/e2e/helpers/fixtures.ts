import type { Page } from '@playwright/test';

/**
 * Creates a ticket via the UI form.
 * Returns the page (now on the ticket detail page).
 */
export async function createTicketViaUI(
  page: Page,
  opts: {
    title: string;
    description?: string;
    priority?: string;
    impact?: string;
    urgency?: string;
  },
) {
  await page.goto('/tickets/new');
  await page.getByLabel('Title').fill(opts.title);
  if (opts.description) {
    await page.getByLabel('Description').fill(opts.description);
  }
  // Selects default to MEDIUM; only change if specified
  if (opts.priority) {
    await page.locator('button').filter({ hasText: /CRITICAL|HIGH|MEDIUM|LOW/ }).first().click();
    await page.getByRole('option', { name: opts.priority }).click();
  }
  await page.getByRole('button', { name: /create ticket/i }).click();
  // Wait for navigation to ticket detail
  await page.waitForURL(/\/tickets\//, { timeout: 10000 });
}

/**
 * Generates a unique ticket title for test isolation.
 */
export function uniqueTitle(prefix = 'Test') {
  return `${prefix} ${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
