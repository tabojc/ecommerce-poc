import { describe, it, expect, beforeEach } from 'vitest';
import { createDbMock, type QueryResult } from '../../test/d1-mock';
import { env } from '../../test/cloudflare-workers';

import { POST as checkout } from '../../pages/api/checkout';

const validBody = {
  customer_name: 'Ana',
  customer_email: 'ana@example.com',
  customer_phone: '0412-1234567',
  payment_method: 'pago_movil',
  payment_reference: '1234',
  items: [{ product_id: 1, quantity: 2 }],
};

function post(body: unknown): Promise<Response> {
  return checkout({
    request: new Request('http://localhost/api/checkout', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  } as unknown as Parameters<typeof checkout>[0]);
}

function useDb(handler?: (sql: string, params: unknown[]) => QueryResult) {
  const mock = createDbMock(handler);
  env.DB = mock.db;
  return mock;
}

beforeEach(() => {
  useDb();
});

describe('POST /api/checkout', () => {
  it('returns 400 for malformed JSON', async () => {
    useDb();

    const res = await post('{not json');

    expect(res.status).toBe(400);
  });

  it.each([
    ['missing customer_name', { ...validBody, customer_name: undefined }],
    ['missing customer_email', { ...validBody, customer_email: undefined }],
    ['invalid customer_email', { ...validBody, customer_email: 'not-an-email' }],
    ['missing customer_phone', { ...validBody, customer_phone: undefined }],
    ['missing payment_method', { ...validBody, payment_method: undefined }],
    ['unsupported payment_method', { ...validBody, payment_method: 'cash' }],
    ['missing payment_reference', { ...validBody, payment_reference: undefined }],
    ['delivery order_type', { ...validBody, order_type: 'delivery' }],
    ['empty items', { ...validBody, items: [] }],
    ['invalid quantity', { ...validBody, items: [{ product_id: 1, quantity: 0 }] }],
    ['invalid product_id', { ...validBody, items: [{ product_id: 'x', quantity: 1 }] }],
  ])('returns 400 for %s', async (_label, body) => {
    useDb();

    const res = await post(body);

    expect(res.status).toBe(400);
  });

  it('returns 409 with the unavailable product when stock is insufficient', async () => {
    useDb((sql) =>
      sql.includes('FROM products') ? { results: [{ id: 1, price: 100, stock: 1 }] } : {}
    );

    const res = await post(validBody);

    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: { product_id: 1, available: 1 } });
  });

  it('returns 201 with the order id and server-side total on success', async () => {
    const { calls } = useDb((sql) => {
      if (sql.includes('FROM products')) return { results: [{ id: 1, price: 100, stock: 5 }] };
      if (sql.includes('SELECT id AS order_id'))
        return { results: [{ order_id: 42, total: 200, status: 'pending' }] };
      return {};
    });

    const res = await post(validBody);

    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ order_id: 42, total: 200, status: 'pending' });
    const orderInsert = calls.find((c) => c.sql.includes('INSERT INTO orders'));
    expect(orderInsert?.sql).toContain("'pending'");
    expect(orderInsert?.params).toEqual([
      'Ana',
      'ana@example.com',
      '0412-1234567',
      200,
      'pago_movil',
      '1234',
    ]);
  });

  it('accepts a transfer with its reference and creates a pending order', async () => {
    const { calls } = useDb((sql) => {
      if (sql.includes('FROM products')) return { results: [{ id: 1, price: 100, stock: 5 }] };
      if (sql.includes('SELECT id AS order_id'))
        return { results: [{ order_id: 43, total: 200, status: 'pending' }] };
      return {};
    });

    const res = await post({ ...validBody, payment_method: 'transfer', payment_reference: 'TR-1' });

    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ order_id: 43, total: 200, status: 'pending' });
    const orderInsert = calls.find((c) => c.sql.includes('INSERT INTO orders'));
    expect(orderInsert?.params).toEqual([
      'Ana',
      'ana@example.com',
      '0412-1234567',
      200,
      'transfer',
      'TR-1',
    ]);
  });

  it('returns 500 without leaking internal error details', async () => {
    useDb(() => {
      throw new Error('SQLITE_ERROR: no such table: products');
    });

    const res = await post(validBody);
    const body = (await res.json()) as Record<string, unknown>;

    expect(res.status).toBe(500);
    expect(JSON.stringify(body)).not.toContain('SQLITE_ERROR');
    expect(body).not.toHaveProperty('error');
  });
});
