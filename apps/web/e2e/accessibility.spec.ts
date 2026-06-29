import { test, expect } from '@playwright/test';

test.describe('Accessibility — WCAG 2.1 AA', () => {
  test('login page has no missing form labels', async ({ page }) => {
    await page.goto('/login');
    const inputs = page.locator('input:not([type="hidden"])');
    const count = await inputs.count();
    for (let i = 0; i < count; i++) {
      const input = inputs.nth(i);
      const id = await input.getAttribute('id');
      if (id) {
        const label = page.locator(`label[for="${id}"]`);
        await expect(label, `Input #${id} must have an associated label`).toBeVisible();
      }
    }
  });

  test('register page has no missing form labels', async ({ page }) => {
    await page.goto('/register');
    const inputs = page.locator('input:not([type="hidden"])');
    const count = await inputs.count();
    for (let i = 0; i < count; i++) {
      const input = inputs.nth(i);
      const id = await input.getAttribute('id');
      if (id) {
        const label = page.locator(`label[for="${id}"]`);
        await expect(label, `Input #${id} must have an associated label`).toBeVisible();
      }
    }
  });

  test('skip link is the first focusable element on login', async ({ page }) => {
    await page.goto('/login');
    await page.keyboard.press('Tab');
    const focused = page.locator(':focus');
    await expect(focused).toHaveText(/Aller au contenu/i);
  });

  test('buttons have accessible names', async ({ page }) => {
    await page.goto('/login');
    const buttons = page.getByRole('button');
    const count = await buttons.count();
    for (let i = 0; i < count; i++) {
      const btn = buttons.nth(i);
      const name = await btn.getAttribute('aria-label') ?? (await btn.textContent())?.trim();
      expect(name, `Button at index ${i} must have an accessible name`).toBeTruthy();
    }
  });

  test('page lang attribute is set to fr', async ({ page }) => {
    await page.goto('/login');
    const lang = await page.locator('html').getAttribute('lang');
    expect(lang).toBe('fr');
  });

  test('focus indicators are visible (focus-visible styles exist)', async ({ page }) => {
    await page.goto('/login');
    // Trigger focus on the email input
    await page.getByLabel('Email').focus();
    const input = page.getByLabel('Email');
    // Check that a ring or outline is applied (class-based check)
    const classAttr = await input.getAttribute('class');
    expect(classAttr).toMatch(/focus:/);
  });

  test('error messages use role="alert"', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('bad@email.com');
    await page.getByLabel('Mot de passe').fill('wrongpass');
    await page.getByRole('button', { name: /Se connecter/i }).click();
    // Wait for error to appear
    const alert = page.getByRole('alert');
    await expect(alert).toBeVisible({ timeout: 5000 });
  });

  test('images and icons have alt text or aria-hidden', async ({ page }) => {
    await page.goto('/login');
    const images = page.locator('img');
    const count = await images.count();
    for (let i = 0; i < count; i++) {
      const img = images.nth(i);
      const alt = await img.getAttribute('alt');
      const ariaHidden = await img.getAttribute('aria-hidden');
      expect(
        alt !== null || ariaHidden === 'true',
        `Image at index ${i} must have alt text or aria-hidden="true"`
      ).toBe(true);
    }
  });

  test('prefers-reduced-motion CSS is present', async ({ page }) => {
    await page.goto('/login');
    const hasReducedMotion = await page.evaluate(() => {
      const sheets = Array.from(document.styleSheets);
      for (const sheet of sheets) {
        try {
          const rules = Array.from(sheet.cssRules ?? []);
          for (const rule of rules) {
            if (rule.cssText?.includes('prefers-reduced-motion')) return true;
          }
        } catch { /* cross-origin */ }
      }
      return false;
    });
    expect(hasReducedMotion).toBe(true);
  });
});
