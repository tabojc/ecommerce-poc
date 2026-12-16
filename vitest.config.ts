import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      // Cloudflare virtual module is only provided by the Workers runtime.
      'cloudflare:workers': new URL('./src/test/cloudflare-workers.ts', import.meta.url).pathname,
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.ts'],
    setupFiles: ['./vitest.setup.ts'],
  },
});