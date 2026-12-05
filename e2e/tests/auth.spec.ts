import { expect, test } from '@playwright/test';

// Budget per run: 1 register + 1 login (limit is 5/min per IP for each).
const email = `e2e-${Date.now()}@example.com`;
const password = 'e2e-Passw0rd!';

test.describe.configure({ mode: 'serial' });

test('shows field errors without calling the server', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();

  await expect(page.getByText('Enter your email.')).toBeVisible();
  await expect(page.getByText('Enter your password.')).toBeVisible();
});

test('register, sign in, create a project, sign out', async ({ page }) => {
  await page.goto('/login');

  // Register
  await page.getByRole('button', { name: 'Create one' }).click();
  await page.getByPlaceholder('Your full name').fill('E2E User');
  await page.getByPlaceholder('you@example.com').fill(email);
  await page.getByPlaceholder('••••••••').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Account created successfully')).toBeVisible();

  // Sign in (the form returns to login mode after registering)
  await page.getByPlaceholder('you@example.com').fill(email);
  await page.getByPlaceholder('••••••••').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  // Reactive-form modal: the project is created and listed
  await page.goto('/projects');
  const name = `E2E project ${Date.now()}`;
  await page.getByRole('button', { name: 'New project' }).first().click();
  await page.getByLabel('Project name').fill(name);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText(name)).toBeVisible();

  // Sign out returns to the login page and the guard keeps us there
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/projects');
  await expect(page).toHaveURL(/\/login$/);
});
