/**
 * Test stub for the Cloudflare Workers virtual module (`cloudflare:workers`).
 * Aliased in vitest.config.ts so API handlers can be imported in tests.
 */
export const env = {
  DB: undefined as unknown as D1Database,
  ADMIN_PASSWORD: 'test-secret',
  PRODUCT_WRITE_PASSWORD: 'test-secret',
};
