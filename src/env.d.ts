// Local Env extensions for runtime-only bindings not in wrangler.jsonc
declare namespace Cloudflare {
  interface Env {
    ADMIN_PASSWORD?: string;
  }
}
declare module 'cloudflare:workers' {
  export const env: {
    DB: D1Database;
    IMAGES_BUCKET: R2Bucket;
    ASSETS: Fetcher;
    ADMIN_PASSWORD?: string;
    [key: string]: unknown;
  };
}
