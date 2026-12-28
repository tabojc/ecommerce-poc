import type { APIContext } from 'astro';
import { env } from 'cloudflare:workers';
import { D1OrderRepository } from '../../lib/db/d1';
import {
  InsufficientStockError,
  type CheckoutInput,
  type CheckoutPaymentMethod,
} from '../../lib/db/interfaces';

const PAYMENT_METHODS: CheckoutPaymentMethod[] = ['pago_movil', 'transfer'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  if (!EMAIL_PATTERN.test(raw.customer_email.trim())) return null;
  if (
    typeof raw.payment_method !== 'string' ||
    !PAYMENT_METHODS.includes(raw.payment_method as CheckoutPaymentMethod)
  ) {
    return null;
  }
  if (typeof raw.customer_phone !== 'string' || !raw.customer_phone.trim()) return null;
  if (typeof raw.payment_reference !== 'string' || !raw.payment_reference.trim()) return null;
  // G1 no incluye delivery; no aceptar un pedido delivery silenciosamente.
  if (raw.order_type !== undefined && raw.order_type !== 'pickup') return null;
  if (!Array.isArray(raw.items) || raw.items.length === 0) return null;

  const items: CheckoutInput['items'] = [];
  for (const entry of raw.items) {
    if (!entry || typeof entry !== 'object') return null;
    const item = entry as Record<string, unknown>;
    const productId = item.product_id as number;
    const quantity = item.quantity as number;
    if (!Number.isInteger(productId) || productId <= 0) return null;
    if (!Number.isInteger(quantity) || quantity <= 0) return null;
    items.push({ product_id: productId, quantity: quantity });
  }

  return {
    customer_name: raw.customer_name.trim(),
    customer_email: raw.customer_email.trim(),
    customer_phone: raw.customer_phone.trim(),
    items,
    payment_method: raw.payment_method as CheckoutPaymentMethod,
    payment_reference: raw.payment_reference.trim(),
  };
}

export async function POST(context: APIContext) {
  const request = context.request;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({
      status: 'error',
      message: 'Invalid JSON body'
    }, 400);
  }

  const input = parseCheckoutInput(body);
  if (!input) {
    return json({ status: 'error', message: 'Invalid checkout payload' }, 400);
  }

  try {
    const repo = new D1OrderRepository(env.DB);
    const result = await repo.checkout(input);
    return json({
      order_id: result.order_id,
      total: result.total,
      status: result.status
    }, 201);
  } catch (error) {
    if (error instanceof InsufficientStockError) {
      return json({
        error: {
          product_id: error.productId,
          available: error.available
        },
      }, 409);
    }
    console.error('Checkout failed', error);
    return json({
      status: 'error',
      message: 'Checkout failed'
    }, 500);
  }
}