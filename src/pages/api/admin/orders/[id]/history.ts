import { env } from 'cloudflare:workers';
import { D1OrderRepository } from '../../../../../lib/db/d1';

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

export async function GET({ request, params }: { request: Request; params: { id: string } }) {
  const authError = requireAuth(request);
  if (authError) return authError;

  const id = Number(params.id);
  if (Number.isNaN(id)) {
    return json({ status: 'error', message: 'Invalid order id' }, 400);
  }

  try {
    const repo = new D1OrderRepository(env.DB);

    // Verify order exists
    const order = await repo.getOrderStatus(id);
    if (order === null) {
      return json({ status: 'error', message: 'Order not found' }, 404);
    }

    const history = await repo.getStatusHistory(id);
    return json({ history }, 200);
  } catch (error) {
    console.error('Failed to fetch order status history', error);
    return json({ status: 'error', message: 'Failed to fetch order status history' }, 500);
  }
}