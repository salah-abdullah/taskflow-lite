import { expect, test } from '@playwright/test';

// Same values the stack was started with (see .env). Skipped without them.
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;

test.skip(!adminEmail || !adminPassword, 'ADMIN_EMAIL / ADMIN_PASSWORD not set');

// Budget: 1 login (the limit is 5/min per IP; auth.spec.ts uses 1 register + 1 login).
test('admin sees the Users page and can search it', async ({ page }) => {
  await page.goto('/login');
  await page.getByPlaceholder('you@example.com').fill(adminEmail!);
  await page.getByPlaceholder('••••••••').fill(adminPassword!);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto('/users');
  await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();
  await expect(page.getByText(adminEmail!)).toBeVisible();

  // The list reloads (httpResource) with the debounced search text.
  const search = page.getByPlaceholder('Search by name or email…');
  await search.fill('no-such-user-' + Date.now());
  await expect(page.getByText(adminEmail!)).toBeHidden();
  await search.fill(adminEmail!);
  await expect(page.getByText(adminEmail!)).toBeVisible();
});
