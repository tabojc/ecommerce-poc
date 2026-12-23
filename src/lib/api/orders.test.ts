import { describe, it, expect, beforeEach } from 'vitest';
import { createDbMock, type QueryResult } from '../../test/d1-mock';
import { env } from '../../test/cloudflare-workers';

import { GET as listOrders } from '../../pages/api/orders/index';
import { PATCH as cancelOrder } from '../../pages/api/orders/[id]/cancel';

const pendingOrder = { id: 10, customer_email: 'ana@example.com', status: 'pending', total: 2500 };

function useDb(handler?: (sql: string, params: unknown[]) => QueryResult) {
  const mock = createDbMock(handler);
  env.DB = mock.db;
  return mock;
}

beforeEach(() => {
  useDb();
});

describe('GET /api/orders', () => {
  it('returns 400 when the email query param is missing', async () => {
    const res = await listOrders({ url: new URL('http://localhost/api/orders') });

    expect(res.status).toBe(400);
  });

  it('returns 200 with the orders for that email', async () => {
    const { calls } = useDb(() => ({ results: [pendingOrder] }));

    const res = await listOrders({
      url: new URL('http://localhost/api/orders?email=ana%40example.com'),
    });

    expect(calls[0].params).toEqual(['ana@example.com']);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ orders: [pendingOrder] });
  });
});

describe('PATCH /api/orders/:id/cancel', () => {
  it('returns 400 for a non-numeric id', async () => {
    const res = await cancelOrder({ params: { id: 'abc' } });

    expect(res.status).toBe(400);
  });

  it('returns 404 when the order does not exist', async () => {
    useDb(() => ({ first: undefined }));

    const res = await cancelOrder({ params: { id: '999' } });

    expect(res.status).toBe(404);
  });

  it('returns 422 when the order is not pending', async () => {
    useDb(() => ({ first: { ...pendingOrder, status: 'paid' } }));

    const res = await cancelOrder({ params: { id: '10' } });

    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ status: 'error', message: 'Order is not pending' });
  });

  it('returns 200 with the cancelled order and restores stock', async () => {
    const cancelled = { ...pendingOrder, status: 'cancelled' };
    const { calls } = useDb((sql) => {
      if (sql.includes('FROM order_items')) return { results: [{ product_id: 1, quantity: 2 }] };
      if (sql.includes('FROM orders')) return { first: pendingOrder, results: [cancelled] };
      return {};
    });

    const res = await cancelOrder({ params: { id: '10' } });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok', order: cancelled });
    expect(calls.some((c) => c.sql.includes('UPDATE products'))).toBe(true);
  });
});
