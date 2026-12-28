import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  fullyParallel: false,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4322',
  },
  webServer: {
    command: 'astro dev --port 4322',
    url: 'http://localhost:4322/cart',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
