import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  fullyParallel: false,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4321',
  },
  webServer: {
    command: 'astro dev --background',
    url: 'http://localhost:4321/cart',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
