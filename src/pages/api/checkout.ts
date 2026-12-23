import { env } from 'cloudflare:workers';
import { D1OrderRepository } from '../../lib/db/d1';
import { InsufficientStockError, type CheckoutInput } from '../../lib/db/interfaces';

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parseCheckoutInput(body: unknown): CheckoutInput | null {
  if (!body || typeof body !== 'object') return null;
  const raw = body as Record<string, unknown>;

  if (typeof raw.customer_name !== 'string' || !raw.customer_name.trim()) return null;
  if (typeof raw.customer_email !== 'string' || !raw.customer_email.trim()) return null;
  if (typeof raw.payment_method !== 'string' || !raw.payment_method.trim()) return null;
  if (!Array.isArray(raw.items) || raw.items.length === 0) return null;

  const items: CheckoutInput['items'] = [];
  for (const entry of raw.items) {
    if (!entry || typeof entry !== 'object') return null;
    const item = entry as Record<string, unknown>;
    if (!Number.isInteger(item.product_id) || (item.product_id as number) <= 0) return null;
    if (!Number.isInteger(item.quantity) || (item.quantity as number) <= 0) return null;
    items.push({ product_id: item.product_id as number, quantity: item.quantity as number });
  }

  return {
    customer_name: raw.customer_name,
    customer_email: raw.customer_email,
    customer_phone: typeof raw.customer_phone === 'string' ? raw.customer_phone : undefined,
    shipping_address: typeof raw.shipping_address === 'string' ? raw.shipping_address : undefined,
    items,
    payment_method: raw.payment_method,
    payment_reference:
      typeof raw.payment_reference === 'string' ? raw.payment_reference : undefined,
  };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ status: 'error', message: 'Invalid JSON body' }, 400);
  }

  const input = parseCheckoutInput(body);
  if (!input) {
    return json({ status: 'error', message: 'Invalid checkout payload' }, 400);
  }

  try {
    const repo = new D1OrderRepository(env.DB);
    const result = await repo.checkout(input);
    return json({ order_id: result.order_id, total: result.total }, 201);
  } catch (error) {
    if (error instanceof InsufficientStockError) {
      return json({ error: { product_id: error.productId, available: error.available } }, 409);
    }
    console.error('Checkout failed', error);
    return json({ status: 'error', message: 'Checkout failed' }, 500);
  }
}
