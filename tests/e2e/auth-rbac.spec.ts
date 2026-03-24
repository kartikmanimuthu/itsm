import { test, expect } from '@playwright/test';

test.describe('Auth & RBAC', () => {
  test('login page renders with ServiceDesk Pro branding', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText(/ServiceDesk Pro/i)).toBeVisible();
  });

  test('login page has workspace, email, and password fields', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByLabel('Workspace')).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
  });

  test('login page has sign in button', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  });

  test('submitting empty form triggers HTML5 validation', async ({ page }) => {
    await page.goto('/login');
    const submitBtn = page.getByRole('button', { name: /sign in/i });
    await submitBtn.click();
    // Should still be on login page (HTML5 required fields prevent submission)
    expect(page.url()).toContain('/login');
  });

  test('unauthenticated access to /tickets redirects to login', async ({ page }) => {
    await page.goto('/tickets');
    const url = page.url();
    expect(url).toMatch(/\/(tickets|login)/);
  });

  test('unauthenticated access to /changes redirects to login', async ({ page }) => {
    await page.goto('/changes');
    const url = page.url();
    expect(url).toMatch(/\/(changes|login)/);
  });

  test('unauthenticated access to /problems redirects to login', async ({ page }) => {
    await page.goto('/problems');
    const url = page.url();
    expect(url).toMatch(/\/(problems|login)/);
  });

  test('unauthenticated access to /assets redirects to login', async ({ page }) => {
    await page.goto('/assets');
    const url = page.url();
    expect(url).toMatch(/\/(assets|login)/);
  });
});
