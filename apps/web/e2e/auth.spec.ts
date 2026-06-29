import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('login page renders correctly', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveTitle(/PulsePass/);
    await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Mot de passe')).toBeVisible();
    await expect(page.getByRole('button', { name: /Se connecter/i })).toBeVisible();
  });

  test('register link is present on login page', async ({ page }) => {
    await page.goto('/login');
    const registerLink = page.getByRole('link', { name: /S'inscrire/i });
    await expect(registerLink).toBeVisible();
    await registerLink.click();
    await expect(page).toHaveURL(/\/register/);
  });

  test('forgot password link navigates correctly', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: /Mot de passe oublie/i }).click();
    await expect(page).toHaveURL(/\/forgot-password/);
  });

  test('register page renders correctly', async ({ page }) => {
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: /Créer un compte/i })).toBeVisible();
    await expect(page.getByLabel(/Prénom/i)).toBeVisible();
    await expect(page.getByLabel(/Email/i)).toBeVisible();
  });

  test('login form shows error on invalid credentials', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('wrong@example.com');
    await page.getByLabel('Mot de passe').fill('wrongpassword');
    await page.getByRole('button', { name: /Se connecter/i }).click();
    await expect(page.getByRole('alert')).toBeVisible({ timeout: 5000 });
  });

  test('login form validates required fields', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Se connecter/i }).click();
    const emailInput = page.getByLabel('Email');
    await expect(emailInput).toBeFocused();
  });

  test('unauthenticated user is redirected from protected routes', async ({ page }) => {
    await page.goto('/home');
    await expect(page).toHaveURL(/\/login/);
  });

  test('skip link is present and functional', async ({ page }) => {
    await page.goto('/login');
    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: /Aller au contenu/i });
    await expect(skipLink).toBeFocused();
  });
});
