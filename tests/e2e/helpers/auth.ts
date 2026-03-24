import { test as base, expect, type Page } from '@playwright/test';

/**
 * Login helper — fills the login form and submits.
 * Assumes the app redirects unauthenticated users to /login.
 */
export async function login(
  page: Page,
  opts: { email?: string; password?: string; tenantSlug?: string } = {},
) {
  const {
    email = 'admin@acme.com',
    password = 'password123',
    tenantSlug = 'acme',
  } = opts;

  await page.goto('/login');
  await page.getByLabel('Workspace').fill(tenantSlug);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
  // Wait for redirect away from login
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 10000 });
}

/**
 * Authenticated test fixture — logs in before each test.
 */
export const test = base.extend<{ authenticatedPage: Page }>({
  authenticatedPage: async ({ page }, use) => {
    await login(page);
    await use(page);
  },
});

export { expect };
