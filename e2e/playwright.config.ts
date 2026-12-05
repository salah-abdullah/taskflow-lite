import { defineConfig, devices } from '@playwright/test';

// Needs the whole stack up (`docker compose up -d`). Override the UI address with UI_URL.
export default defineConfig({
  testDir: './tests',
  // Register/login are limited to 5/min per IP, so the suite runs serially and stays small.
  workers: 1,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.UI_URL ?? 'http://localhost:4200',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
