import { describe, it, expect } from 'vitest';
import { D1ProductRepository, D1OrderRepository } from './d1';

/**
 * Minimal D1 mock: records every prepared statement and its bound params,
 * and answers with canned rows via a handler.
 */
type QueryResult = { results?: unknown[]; first?: unknown };

function createDbMock(handler: (sql: string, params: unknown[]) => QueryResult = () => ({})) {
  const calls: { sql: string; params: unknown[] }[] = [];

  const statement = (sql: string) => {
    const execute = (params: unknown[]) => {
      calls.push({ sql, params });
      const result = handler(sql, params);
      return {
        all: async () => ({ results: result.results ?? [] }),
        first: async () => result.first ?? null,
        run: async () => ({ success: true }),
      };
    };
    return {
      bind: (...params: unknown[]) => execute(params),
      all: async () => execute([]).all(),
      first: async () => execute([]).first(),
    };
  };

  return {
    db: { prepare: statement } as unknown as D1Database,
    calls,
  };
}

const productRow = {
  id: 1,
  name: 'Remera',
  description: null,
  price: 1000,
  stock: 5,
  image_url: null,
  image_r2_key: null,
  category: 'clothing',
  is_active: 1,
  created_at: '2026-12-01 00:00:00',
  updated_at: '2026-12-01 00:00:00',
};

describe('D1ProductRepository', () => {
  it('getAll only queries active products and returns rows', async () => {
    const { db, calls } = createDbMock(() => ({ results: [productRow] }));
    const repo = new D1ProductRepository(db);

    const products = await repo.getAll();

    expect(calls[0].sql).toContain('is_active = 1');
    expect(products).toEqual([productRow]);
  });

  it('getById binds the id and returns the product', async () => {
    const { db, calls } = createDbMock(() => ({ first: productRow }));
    const repo = new D1ProductRepository(db);

    const product = await repo.getById(7);

    expect(calls[0].params).toEqual([7]);
    expect(calls[0].sql).toContain('is_active = 1');
    expect(product).toEqual(productRow);
  });

  it('getById returns null when the product does not exist', async () => {
    const { db } = createDbMock(() => ({ first: undefined }));
    const repo = new D1ProductRepository(db);

    expect(await repo.getById(999)).toBeNull();
  });

  it('getByCategory binds the category', async () => {
    const { db, calls } = createDbMock(() => ({ results: [productRow] }));
    const repo = new D1ProductRepository(db);

    await repo.getByCategory('clothing');

    expect(calls[0].params).toEqual(['clothing']);
    expect(calls[0].sql).toContain('category = ?');
  });
});

describe('D1OrderRepository', () => {
  const orderRow = { id: 10, status: 'pending', total: 2500 };

  it('create persists payment_method and payment_reference with status pending by default', async () => {
    const { db, calls } = createDbMock(() => ({ first: orderRow }));
    const repo = new D1OrderRepository(db);

    const order = await repo.create({
      customer_name: 'Ana',
      customer_email: 'ana@example.com',
      total: 2500,
      payment_method: 'pago_movil',
      payment_reference: '1234',
    });

    const { sql, params } = calls[0];
    expect(sql).toContain('payment_method');
    expect(sql).toContain('payment_reference');
    expect(params).toEqual([
      'Ana',
      'ana@example.com',
      null,
      null,
      2500,
      'pending',
      null,
      null,
      'pago_movil',
      '1234',
    ]);
    expect(order).toEqual(orderRow);
  });

  it('create respects an explicit status', async () => {
    const { db, calls } = createDbMock(() => ({ first: orderRow }));
    const repo = new D1OrderRepository(db);

    await repo.create({
      customer_name: 'Ana',
      customer_email: 'ana@example.com',
      total: 100,
      status: 'payment_review',
    });

    expect(calls[0].params[5]).toBe('payment_review');
  });

  it('getItemsByOrderId binds the order id', async () => {
    const item = { id: 1, order_id: 10, product_id: 3, quantity: 2, price: 500 };
    const { db, calls } = createDbMock(() => ({ results: [item] }));
    const repo = new D1OrderRepository(db);

    const items = await repo.getItemsByOrderId(10);

    expect(calls[0].params).toEqual([10]);
    expect(items).toEqual([item]);
  });
});
