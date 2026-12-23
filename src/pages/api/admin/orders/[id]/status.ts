import { env } from 'cloudflare:workers';
import { D1OrderRepository } from '../../../../../lib/db/d1';
import { OrderNotCancellableError } from '../../../../../lib/db/interfaces';
import {
  InvalidOrderTransitionError,
  InvalidOrderActorError,
  VALID_TRANSITIONS,
} from '../../../../../lib/db/transitions';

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

export async function PATCH({ request, params }: { request: Request; params: { id: string } }) {
  const authError = requireAuth(request);
  if (authError) return authError;

  const id = Number(params.id);
  if (Number.isNaN(id)) {
    return json({ status: 'error', message: 'Invalid order id' }, 400);
  }

  let body: { toStatus?: string; actor?: string; note?: string };
  try {
    body = await request.json();
  } catch {
    return json({ status: 'error', message: 'Invalid JSON body' }, 400);
  }

  const { toStatus, actor, note } = body;
  if (!toStatus || typeof toStatus !== 'string') {
    return json({ status: 'error', message: 'toStatus is required' }, 400);
  }
  if (!actor || typeof actor !== 'string') {
    return json({ status: 'error', message: 'actor is required' }, 400);
  }

  // Validate actor is one of the allowed ones
  const validActors = ['customer', 'operator', 'kitchen', 'system'];
  if (!validActors.includes(actor)) {
    return json(
      { status: 'error', message: `Invalid actor. Valid: ${validActors.join(', ')}` },
      422
    );
  }

  // Validate transition is allowed (check from current status)
  try {
    const repo = new D1OrderRepository(env.DB);

    // First get current order status to validate transition
    const fromStatus = await repo.getOrderStatus(id);

    if (fromStatus === null) {
      return json({ status: 'error', message: 'Order not found' }, 404);
    }

    const allowed = VALID_TRANSITIONS[fromStatus];
    if (!allowed || !allowed.includes(toStatus)) {
      return json(
        {
          status: 'error',
          message: `Invalid transition: ${fromStatus} → ${toStatus}. Valid from ${fromStatus}: ${allowed?.join(', ') ?? 'none'}`,
        },
        422
      );
    }

    // Now perform the update with audit trail
    const order = await repo.updateStatus(id, toStatus, actor, note);
    if (!order) {
      return json({ status: 'error', message: 'Order not found' }, 404);
    }
    return json({ status: 'ok', order }, 200);
  } catch (error) {
    if (error instanceof InvalidOrderTransitionError) {
      return json({ status: 'error', message: error.message }, 422);
    }
    if (error instanceof InvalidOrderActorError) {
      return json({ status: 'error', message: error.message }, 422);
    }
    if (error instanceof OrderNotCancellableError) {
      return json({ status: 'error', message: 'Order is not pending' }, 422);
    }
    console.error('Failed to update order status', error);
    return json({ status: 'error', message: 'Failed to update order status' }, 500);
  }
}
