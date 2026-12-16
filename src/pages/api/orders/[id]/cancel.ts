import { env } from 'cloudflare:workers';
import { D1OrderRepository } from '../../../../lib/db/d1';
import { OrderNotCancellableError } from '../../../../lib/db/interfaces';

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function PATCH({ params }: { params: { id: string } }) {
  const id = Number(params.id);
  if (Number.isNaN(id)) {
    return json({ status: 'error', message: 'Invalid order id' }, 400);
  }

  try {
    const repo = new D1OrderRepository(env.DB);
    const order = await repo.cancel(id);
    if (!order) {
      return json({ status: 'error', message: 'Order not found' }, 404);
    }
    return json({ status: 'ok', order }, 200);
  } catch (error) {
    if (error instanceof OrderNotCancellableError) {
      return json({ status: 'error', message: 'Order is not pending' }, 422);
    }
    console.error('Failed to cancel order', error);
    return json({ status: 'error', message: 'Failed to cancel order' }, 500);
  }
}
