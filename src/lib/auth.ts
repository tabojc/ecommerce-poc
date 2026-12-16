/**
 * Shared auth utilities for API endpoints.
 * Uses Bearer token from Authorization header against env bindings.
 */

import { env } from 'cloudflare:workers';

export interface AuthConfig {
  /** Environment variable name for the password/secret */
  envKey: 'ADMIN_PASSWORD' | string;
  /** Optional custom error message for 401 */
  unauthorizedMessage?: string;
  /** Optional custom error message for 500 (not configured) */
  notConfiguredMessage?: string;
}

export function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Checks Bearer token auth for a given env key.
 * Returns null if authorized, or a 401/500 Response if not.
 */
export function requireAuth(request: Request, config: AuthConfig): Response | null {
  const expected = env[config.envKey as keyof typeof env] as string | undefined;
  if (!expected) {
    console.error(`Auth not configured: ${config.envKey} is not set`);
    return jsonResponse(
      { status: 'error', message: config.notConfiguredMessage ?? 'Auth not configured' },
      500,
    );
  }
  const auth = request.headers.get('Authorization');
  if (!auth || auth !== `Bearer ${expected}`) {
    return jsonResponse(
      { status: 'error', message: config.unauthorizedMessage ?? 'Unauthorized' },
      401,
    );
  }
  return null;
}

/** Pre-configured admin auth (uses ADMIN_PASSWORD) */
export const requireAdminAuth = (request: Request) =>
  requireAuth(request, { envKey: 'ADMIN_PASSWORD' });

/** Pre-configured product write auth (uses PRODUCT_WRITE_PASSWORD or falls back to ADMIN_PASSWORD) */
export const requireProductWriteAuth = (request: Request) =>
  requireAuth(request, {
    envKey: 'PRODUCT_WRITE_PASSWORD',
    unauthorizedMessage: 'Unauthorized: product write access required',
    notConfiguredMessage: 'Product write auth not configured',
  });