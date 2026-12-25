import { describe, it, expect, beforeEach } from 'vitest';
import { createDbMock, type QueryResult } from '../../test/d1-mock';
import { env } from '../../test/cloudflare-workers';

import { GET as listAdminOrders } from '../../pages/api/admin/orders/index';
import { GET as getAdminOrder } from '../../pages/api/admin/orders/[id]';
import { PATCH as updateOrderStatus } from '../../pages/api/admin/orders/[id]/status';

const pendingOrder = { id: 10, customer_email: 'ana@example.com', status: 'pending', total: 2500 };
const paidOrder = { ...pendingOrder, status: 'paid' };
const inKitchenOrder = { ...pendingOrder, status: 'in_kitchen' };

function useDb(handler?: (sql: string, params: unknown[]) => QueryResult) {
  const mock = createDbMock(handler);
  env.DB = mock.db;
  return mock;
}

function makeRequest(
  overrides: { headers?: Record<string, string>; body?: unknown; method?: string } = {}
) {
  return {
    headers: new Headers(overrides.headers || {}),
    json: async () => overrides.body,
    method: overrides.method || 'GET',
  } as unknown as Request;
}

describe('GET /api/admin/orders', () => {
  beforeEach(() => {
    useDb();
  });

  it('returns 401 when Authorization header is missing', async () => {
    const req = makeRequest();
    const res = await listAdminOrders({
      request: req,
      url: new URL('http://localhost/api/admin/orders?status=pending'),
    });

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ status: 'error', message: 'Unauthorized' });
  });

  it('returns 401 when Authorization header is invalid', async () => {
    const req = makeRequest({ headers: { Authorization: 'Bearer wrong' } });
    const res = await listAdminOrders({
      request: req,
      url: new URL('http://localhost/api/admin/orders?status=pending'),
    });

    expect(res.status).toBe(401);
  });

  it('returns 400 when neither status nor email query param is provided', async () => {
    const req = makeRequest({ headers: { Authorization: 'Bearer test-secret' } });
    const res = await listAdminOrders({
      request: req,
      url: new URL('http://localhost/api/admin/orders'),
    });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      status: 'error',
      message: 'status or email query param is required',
    });
  });

  it('returns 200 with orders filtered by status', async () => {
    const orders = [pendingOrder, { ...pendingOrder, id: 11 }];
    const { calls } = useDb(() => ({ results: orders }));
    const req = makeRequest({ headers: { Authorization: 'Bearer test-secret' } });
    const res = await listAdminOrders({
      request: req,
      url: new URL('http://localhost/api/admin/orders?status=pending'),
    });

    expect(calls[0].params).toEqual(['pending']);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ orders, total: 2, limit: 50, offset: 0 });
  });

  it('returns 200 with orders filtered by email', async () => {
    const orders = [pendingOrder];
    const { calls } = useDb(() => ({ results: orders }));
    const req = makeRequest({ headers: { Authorization: 'Bearer test-secret' } });
    const res = await listAdminOrders({
      request: req,
      url: new URL('http://localhost/api/admin/orders?email=ana%40example.com'),
    });

    expect(calls[0].params).toEqual(['ana@example.com']);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ orders, total: 1, limit: 50, offset: 0 });
  });

  it('supports pagination with limit and offset', async () => {
    const orders = Array.from({ length: 10 }, (_, i) => ({ ...pendingOrder, id: i + 1 }));
    const { calls } = useDb(() => ({ results: orders }));
    const req = makeRequest({ headers: { Authorization: 'Bearer test-secret' } });
    const res = await listAdminOrders({
      request: req,
      url: new URL('http://localhost/api/admin/orders?status=pending&limit=3&offset=2'),
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      orders: typeof orders;
      total: number;
      limit: number;
      offset: number;
    };
    expect(body.orders).toHaveLength(3);
    expect(body.orders[0].id).toBe(3);
    expect(body.total).toBe(10);
    expect(body.limit).toBe(3);
    expect(body.offset).toBe(2);
  });

  it('caps limit at 200', async () => {
    const orders = Array.from({ length: 250 }, (_, i) => ({ ...pendingOrder, id: i + 1 }));
    useDb(() => ({ results: orders }));
    const req = makeRequest({ headers: { Authorization: 'Bearer test-secret' } });
    const res = await listAdminOrders({
      request: req,
      url: new URL('http://localhost/api/admin/orders?status=pending&limit=500'),
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      orders: typeof orders;
      total: number;
      limit: number;
      offset: number;
    };
    expect(body.orders).toHaveLength(200);
    expect(body.limit).toBe(200);
  });
});

describe('GET /api/admin/orders/:id', () => {
  beforeEach(() => {
    useDb();
  });

  it('returns 401 when Authorization header is missing', async () => {
    const req = makeRequest();
    const res = await getAdminOrder({ request: req, params: { id: '10' } });

    expect(res.status).toBe(401);
  });

  it('returns 400 for a non-numeric id', async () => {
    const req = makeRequest({ headers: { Authorization: 'Bearer test-secret' } });
    const res = await getAdminOrder({ request: req, params: { id: 'abc' } });

    expect(res.status).toBe(400);
  });

  it('returns 404 when the order does not exist', async () => {
    useDb((sql) => {
      if (sql.includes('SELECT * FROM orders WHERE id')) return { first: null };
      return {};
    });
    const req = makeRequest({ headers: { Authorization: 'Bearer test-secret' } });
    const res = await getAdminOrder({ request: req, params: { id: '999' } });

    expect(res.status).toBe(404);
  });

  it('returns the order and its items', async () => {
    const items = [
      { id: 1, order_id: 10, product_id: 3, quantity: 2, price: 500, product_name: 'Pizza' },
    ];
    const { calls } = useDb((sql) => {
      if (sql.includes('SELECT * FROM orders WHERE id')) return { first: pendingOrder };
      if (sql.includes('FROM order_items')) return { results: items };
      return {};
    });
    const req = makeRequest({ headers: { Authorization: 'Bearer test-secret' } });
    const res = await getAdminOrder({ request: req, params: { id: '10' } });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ order: pendingOrder, items });
    expect(calls).toHaveLength(2);
    expect(calls[0].params).toEqual([10]);
    expect(calls[1].params).toEqual([10]);
  });
});

describe('PATCH /api/admin/orders/:id/status', () => {
  beforeEach(() => {
    useDb();
  });

  it('returns 401 when Authorization header is missing', async () => {
    const req = makeRequest({ method: 'PATCH', body: { toStatus: 'paid', actor: 'operator' } });
    const res = await updateOrderStatus({ request: req, params: { id: '10' } });

    expect(res.status).toBe(401);
  });

  it('returns 400 for non-numeric id', async () => {
    const req = makeRequest({
      headers: { Authorization: 'Bearer test-secret' },
      method: 'PATCH',
      body: { toStatus: 'paid', actor: 'operator' },
    });
    const res = await updateOrderStatus({ request: req, params: { id: 'abc' } });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ status: 'error', message: 'Invalid order id' });
  });

  it('returns 400 when toStatus is missing', async () => {
    const req = makeRequest({
      headers: { Authorization: 'Bearer test-secret' },
      method: 'PATCH',
      body: { actor: 'operator' },
    });
    const res = await updateOrderStatus({ request: req, params: { id: '10' } });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ status: 'error', message: 'toStatus is required' });
  });

  it('returns 400 when actor is missing', async () => {
    const req = makeRequest({
      headers: { Authorization: 'Bearer test-secret' },
      method: 'PATCH',
      body: { toStatus: 'paid' },
    });
    const res = await updateOrderStatus({ request: req, params: { id: '10' } });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ status: 'error', message: 'actor is required' });
  });

  it('returns 422 for invalid actor', async () => {
    const req = makeRequest({
      headers: { Authorization: 'Bearer test-secret' },
      method: 'PATCH',
      body: { toStatus: 'paid', actor: 'manager' },
    });
    const res = await updateOrderStatus({ request: req, params: { id: '10' } });

    expect(res.status).toBe(422);
    const body = (await res.json()) as { message: string };
    expect(body.message).toContain('Invalid actor');
  });

  it('returns 404 when order does not exist', async () => {
    const { calls } = useDb((sql) => {
      if (sql.includes('SELECT status FROM orders WHERE id')) return { first: null };
      return { first: undefined };
    });
    const req = makeRequest({
      headers: { Authorization: 'Bearer test-secret' },
      method: 'PATCH',
      body: { toStatus: 'paid', actor: 'operator' },
    });
    const res = await updateOrderStatus({ request: req, params: { id: '999' } });

    expect(res.status).toBe(404);
  });

  it('returns 200 for valid transition pending → paid', async () => {
    const updatedOrder = { ...pendingOrder, status: 'paid' };
    const { calls } = useDb((sql) => {
      if (sql.includes('FROM orders WHERE id'))
        return { first: pendingOrder, results: [updatedOrder] };
      if (sql.includes('SELECT status FROM orders WHERE id'))
        return { first: { status: 'pending' } };
      return {};
    });
    const req = makeRequest({
      headers: { Authorization: 'Bearer test-secret' },
      method: 'PATCH',
      body: { toStatus: 'paid', actor: 'operator', note: 'Payment verified' },
    });
    const res = await updateOrderStatus({ request: req, params: { id: '10' } });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok', order: updatedOrder });

    const historyInsert = calls.find((c) => c.sql.includes('INSERT INTO order_status_history'));
    expect(historyInsert?.params).toEqual([
      10,
      'pending',
      'paid',
      'Payment verified',
      'operator',
    ]);
  });

  it('returns 200 for valid transition pending → payment_review', async () => {
    const updatedOrder = { ...pendingOrder, status: 'payment_review' };
    const { calls } = useDb((sql) => {
      if (sql.includes('FROM orders WHERE id'))
        return { first: pendingOrder, results: [updatedOrder] };
      if (sql.includes('SELECT status FROM orders WHERE id'))
        return { first: { status: 'pending' } };
      return {};
    });
    const req = makeRequest({
      headers: { Authorization: 'Bearer test-secret' },
      method: 'PATCH',
      body: { toStatus: 'payment_review', actor: 'operator', note: 'Payment received' },
    });
    const res = await updateOrderStatus({ request: req, params: { id: '10' } });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok', order: updatedOrder });

    const historyInsert = calls.find((c) => c.sql.includes('INSERT INTO order_status_history'));
    expect(historyInsert?.params).toEqual([
      10,
      'pending',
      'payment_review',
      'Payment received',
      'operator',
    ]);
  });

  it('returns 200 for valid transition paid → in_kitchen', async () => {
    const updatedOrder = { ...paidOrder, status: 'in_kitchen' };
    const { calls } = useDb((sql) => {
      if (sql.includes('FROM orders WHERE id'))
        return { first: paidOrder, results: [updatedOrder] };
      if (sql.includes('SELECT status FROM orders WHERE id')) return { first: { status: 'paid' } };
      return {};
    });
    const req = makeRequest({
      headers: { Authorization: 'Bearer test-secret' },
      method: 'PATCH',
      body: { toStatus: 'in_kitchen', actor: 'kitchen' },
    });
    const res = await updateOrderStatus({ request: req, params: { id: '10' } });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok', order: updatedOrder });

    const historyInsert = calls.find((c) => c.sql.includes('INSERT INTO order_status_history'));
    expect(historyInsert?.params).toEqual([10, 'paid', 'in_kitchen', null, 'kitchen']);
  });

  it('returns 200 for valid transition in_kitchen → ready', async () => {
    const updatedOrder = { ...inKitchenOrder, status: 'ready' };
    const { calls } = useDb((sql) => {
      if (sql.includes('FROM orders WHERE id'))
        return { first: inKitchenOrder, results: [updatedOrder] };
      if (sql.includes('SELECT status FROM orders WHERE id'))
        return { first: { status: 'in_kitchen' } };
      return {};
    });
    const req = makeRequest({
      headers: { Authorization: 'Bearer test-secret' },
      method: 'PATCH',
      body: { toStatus: 'ready', actor: 'kitchen' },
    });
    const res = await updateOrderStatus({ request: req, params: { id: '10' } });

    expect(res.status).toBe(200);
    const historyInsert = calls.find((c) => c.sql.includes('INSERT INTO order_status_history'));
    expect(historyInsert?.params).toEqual([10, 'in_kitchen', 'ready', null, 'kitchen']);
  });

  it('returns 200 for valid transition ready → out_for_delivery', async () => {
    const updatedOrder = { ...pendingOrder, status: 'out_for_delivery' };
    const { calls } = useDb((sql) => {
      if (sql.includes('FROM orders WHERE id'))
        return { first: { ...pendingOrder, status: 'ready' }, results: [updatedOrder] };
      if (sql.includes('SELECT status FROM orders WHERE id')) return { first: { status: 'ready' } };
      return {};
    });
    const req = makeRequest({
      headers: { Authorization: 'Bearer test-secret' },
      method: 'PATCH',
      body: { toStatus: 'out_for_delivery', actor: 'operator' },
    });
    const res = await updateOrderStatus({ request: req, params: { id: '10' } });

    expect(res.status).toBe(200);
    const historyInsert = calls.find((c) => c.sql.includes('INSERT INTO order_status_history'));
    expect(historyInsert?.params).toEqual([10, 'ready', 'out_for_delivery', null, 'operator']);
  });

  it('returns 200 for valid transition out_for_delivery → delivered', async () => {
    const updatedOrder = { ...pendingOrder, status: 'delivered' };
    const { calls } = useDb((sql) => {
      if (sql.includes('FROM orders WHERE id'))
        return { first: { ...pendingOrder, status: 'out_for_delivery' }, results: [updatedOrder] };
      if (sql.includes('SELECT status FROM orders WHERE id'))
        return { first: { status: 'out_for_delivery' } };
      return {};
    });
    const req = makeRequest({
      headers: { Authorization: 'Bearer test-secret' },
      method: 'PATCH',
      body: { toStatus: 'delivered', actor: 'operator' },
    });
    const res = await updateOrderStatus({ request: req, params: { id: '10' } });

    expect(res.status).toBe(200);
    const historyInsert = calls.find((c) => c.sql.includes('INSERT INTO order_status_history'));
    expect(historyInsert?.params).toEqual([10, 'out_for_delivery', 'delivered', null, 'operator']);
  });

  it('allows cancellation from pending with actor customer', async () => {
    const updatedOrder = { ...pendingOrder, status: 'cancelled' };
    const { calls } = useDb((sql) => {
      if (sql.includes('FROM orders WHERE id'))
        return { first: pendingOrder, results: [updatedOrder] };
      if (sql.includes('SELECT status FROM orders WHERE id'))
        return { first: { status: 'pending' } };
      return {};
    });
    const req = makeRequest({
      headers: { Authorization: 'Bearer test-secret' },
      method: 'PATCH',
      body: { toStatus: 'cancelled', actor: 'customer' },
    });
    const res = await updateOrderStatus({ request: req, params: { id: '10' } });

    expect(res.status).toBe(200);
    const historyInsert = calls.find((c) => c.sql.includes('INSERT INTO order_status_history'));
    expect(historyInsert?.params).toEqual([10, 'pending', 'cancelled', null, 'customer']);
  });

  it('returns 422 for invalid transition delivered → cancelled', async () => {
    const { calls } = useDb((sql) => {
      if (sql.includes('SELECT status FROM orders WHERE id'))
        return { first: { status: 'delivered' } };
      return { first: { ...pendingOrder, status: 'delivered' } };
    });
    const req = makeRequest({
      headers: { Authorization: 'Bearer test-secret' },
      method: 'PATCH',
      body: { toStatus: 'cancelled', actor: 'operator' },
    });
    const res = await updateOrderStatus({ request: req, params: { id: '10' } });

    expect(res.status).toBe(422);
    const body = (await res.json()) as { message: string };
    expect(body.message).toContain('Invalid transition');
  });
});
