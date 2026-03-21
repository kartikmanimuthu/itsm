import { test, expect } from '@playwright/test';

test.describe('Login Page', () => {
  test('renders login page with expected fields', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('input[type="email"], input[name="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"], input[name="password"]')).toBeVisible();
  });

  test('page contains ServiceDesk Pro or Sign in text', async ({ page }) => {
    await page.goto('/login');
    const hasTitle = await page.getByText(/ServiceDesk Pro|Sign in/i).first().isVisible();
    expect(hasTitle).toBeTruthy();
  });

  test('submitting empty form shows validation', async ({ page }) => {
    await page.goto('/login');
    const submitBtn = page.locator('button[type="submit"]');
    if (await submitBtn.isVisible()) {
      await submitBtn.click();
      // HTML5 validation should prevent submission on required fields
      const emailInput = page.locator('input[type="email"], input[name="email"]');
      const isInvalid = await emailInput.evaluate(
        (el: HTMLInputElement) => !el.validity.valid
      );
      expect(isInvalid).toBeTruthy();
    }
  });
});
