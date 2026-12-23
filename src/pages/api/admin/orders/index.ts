import { env } from 'cloudflare:workers';
import { D1OrderRepository } from '../../../../lib/db/d1';
import { OrderNotCancellableError } from '../../../../lib/db/interfaces';
import { VALID_TRANSITIONS } from '../../../../lib/db/transitions';

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function requireAuth(request: Request): Response | null {
  const ADMIN_PASSWORD = env.ADMIN_PASSWORD;
  if (!ADMIN_PASSWORD) {
    console.error('ADMIN_PASSWORD not configured');
    return json({ status: 'error', message: 'Admin auth not configured' }, 500);
  }
  const auth = request.headers.get('Authorization');
  if (!auth || auth !== `Bearer ${ADMIN_PASSWORD}`) {
    return json({ status: 'error', message: 'Unauthorized' }, 401);
  }
  return null;
}

export async function GET({ request, url }: { request: Request; url: URL }) {
  const authError = requireAuth(request);
  if (authError) return authError;

  try {
    const repo = new D1OrderRepository(env.DB);

    const status = url.searchParams.get('status');
    const email = url.searchParams.get('email');
    const limit = Math.min(Number(url.searchParams.get('limit')) || 50, 200);
    const offset = Number(url.searchParams.get('offset')) || 0;

    let orders;
    if (status) {
      orders = await repo.listByStatus(status);
    } else if (email) {
      orders = await repo.listByEmail(email);
    } else {
      return json({ status: 'error', message: 'status or email query param is required' }, 400);
    }

    const total = orders.length;
    const paginated = orders.slice(offset, offset + limit);

    return json({ orders: paginated, total, limit, offset }, 200);
  } catch (error) {
    console.error('Failed to list admin orders', error);
    return json({ status: 'error', message: 'Failed to fetch orders' }, 500);
  }
}
