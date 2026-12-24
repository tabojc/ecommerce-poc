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

  // Validate payment_reference is required for electronic methods
  const electronicMethods = ['pago_movil', 'zelle', 'transfer'];
  const paymentMethod = raw.payment_method;
  const paymentReference = typeof raw.payment_reference === 'string' ? raw.payment_reference.trim() : '';

  if (electronicMethods.includes(paymentMethod) && !paymentReference) {
    return null; // Missing reference for electronic payment
  }

  const items: CheckoutInput['items'] = [];
  for (const entry of raw.items) {
    if (!entry || typeof entry !== 'object') return null;
    const item = entry as Record<string, unknown>;
    if (!Number.isInteger(item.product_id) || (item.product_id as number) <= 0) return null;
    if (!Number.isInteger(item.quantity) || (item.quantity as number) <= 0) return null;
    items.push({ product_id: item.product_id as number, quantity: item.quantity as number });
  }

  // Determine status based on payment method
  const status = electronicMethods.includes(paymentMethod) ? 'payment_review' : 'pending';

  // Determine notes based on payment method
  let notes: string | undefined;
  if (['tarjeta_debito', 'tarjeta_credito'].includes(paymentMethod)) {
    // Note card type from raw.notes or generic placeholder
    notes = typeof raw.notes === 'string' && raw.notes.trim() ? raw.notes.trim() : `Tarjeta ${paymentMethod}`;
  } else if (paymentMethod === 'cash') {
    notes = 'Cash on delivery';
  } else if (paymentMethod === 'transfer') {
    notes = `Transferencia referencia: ${paymentReference}`;
  }

  return {
    customer_name: raw.customer_name,
    customer_email: raw.customer_email,
    customer_phone: typeof raw.customer_phone === 'string' ? raw.customer_phone : undefined,
    shipping_address: typeof raw.shipping_address === 'string' ? raw.shipping_address : undefined,
    items,
    payment_method: paymentMethod,
    payment_reference: paymentReference,
    payment_proof_url: typeof raw.payment_proof_url === 'string' ? raw.payment_proof_url.trim() : undefined,
    notes,
    order_type:
      typeof raw.order_type === 'string' && (raw.order_type === 'pickup' || raw.order_type === 'delivery')
        ? raw.order_type
        : 'pickup',
    delivery_zone_id: typeof raw.delivery_zone_id === 'number' ? raw.delivery_zone_id : undefined,
    delivery_fee: typeof raw.delivery_fee === 'number' ? raw.delivery_fee : 0,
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
    return json({ order_id: result.order_id, total: result.total, status: result.status }, 201);
  } catch (error) {
    if (error instanceof InsufficientStockError) {
      return json({ error: { product_id: error.productId, available: error.available } }, 409);
    }
    console.error('Checkout failed', error);
    return json({ status: 'error', message: 'Checkout failed' }, 500);
  }
}