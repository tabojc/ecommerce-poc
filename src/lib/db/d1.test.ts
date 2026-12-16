import { describe, it, expect } from 'vitest';
import { D1ProductRepository, D1OrderRepository } from './d1';
import { InsufficientStockError, OrderNotCancellableError } from './interfaces';
import { createDbMock } from '../../test/d1-mock';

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

  describe('checkout', () => {
    const productRows = [
      { id: 1, price: 100, stock: 5 },
      { id: 2, price: 250, stock: 1 },
    ];

    const input = {
      customer_name: 'Ana',
      customer_email: 'ana@example.com',
      payment_method: 'pago_movil',
      items: [
        { product_id: 1, quantity: 2 },
        { product_id: 2, quantity: 1 },
      ],
    };

    it('rejects with InsufficientStockError when stock is insufficient and writes nothing', async () => {
      const { db, calls } = createDbMock((sql) =>
        sql.includes('FROM products') ? { results: productRows } : {}
      );
      const repo = new D1OrderRepository(db);

      const attempt = repo.checkout({
        ...input,
        items: [{ product_id: 2, quantity: 2 }],
      });

      await expect(attempt).rejects.toBeInstanceOf(InsufficientStockError);
      await expect(attempt).rejects.toMatchObject({ productId: 2, available: 1 });
      expect(calls).toHaveLength(1);
      expect(calls[0].sql).toContain('FROM products');
    });

    it('rejects with available 0 when the product does not exist or is inactive', async () => {
      const { db } = createDbMock((sql) => (sql.includes('FROM products') ? { results: [] } : {}));
      const repo = new D1OrderRepository(db);

      await expect(
        repo.checkout({ ...input, items: [{ product_id: 9, quantity: 1 }] })
      ).rejects.toMatchObject({ productId: 9, available: 0 });
    });

    it('aggregates duplicate lines before validating stock', async () => {
      const { db } = createDbMock((sql) =>
        sql.includes('FROM products') ? { results: [{ id: 2, price: 250, stock: 1 }] } : {}
      );
      const repo = new D1OrderRepository(db);

      await expect(
        repo.checkout({
          ...input,
          items: [
            { product_id: 2, quantity: 1 },
            { product_id: 2, quantity: 1 },
          ],
        })
      ).rejects.toMatchObject({ productId: 2, available: 1 });
    });

    it('creates order + items + stock updates in one batch with a server-side total', async () => {
      const { db, calls } = createDbMock((sql) => {
        if (sql.includes('FROM products')) return { results: productRows };
        if (sql.includes('SELECT id AS order_id')) return { results: [{ order_id: 10, total: 450 }] };
        return {};
      });
      const repo = new D1OrderRepository(db);

      const result = await repo.checkout({
        ...input,
        payment_reference: '1234',
      });

      expect(result).toEqual({ order_id: 10, total: 450 });

      const batchCalls = calls.slice(1);
      const orderInsert = batchCalls.find((c) => c.sql.includes('INSERT INTO orders'));
      expect(orderInsert?.sql).toContain("'pending'");
      expect(orderInsert?.params).toEqual([
        'Ana',
        'ana@example.com',
        null,
        null,
        450,
        'pago_movil',
        '1234',
      ]);

      const itemInserts = batchCalls.filter((c) => c.sql.includes('INSERT INTO order_items'));
      expect(itemInserts.map((c) => c.params)).toEqual([
        [1, 2, 100],
        [2, 1, 250],
      ]);

      const stockUpdates = batchCalls.filter((c) => c.sql.includes('UPDATE products'));
      expect(stockUpdates.map((c) => c.params)).toEqual([
        [2, 1],
        [1, 2],
      ]);

      expect(batchCalls.at(-1)?.sql).toContain('SELECT id AS order_id');
    });
  });

  describe('listByEmail', () => {
    it('binds the email and returns orders newest first', async () => {
      const rows = [{ id: 10, customer_email: 'ana@example.com', status: 'pending', total: 2500 }];
      const { db, calls } = createDbMock(() => ({ results: rows }));
      const repo = new D1OrderRepository(db);

      const orders = await repo.listByEmail('ana@example.com');

      expect(calls[0].params).toEqual(['ana@example.com']);
      expect(calls[0].sql).toContain('customer_email = ?');
      expect(calls[0].sql).toContain('ORDER BY created_at DESC');
      expect(orders).toEqual(rows);
    });
  });

  describe('cancel', () => {
    const pendingOrder = { id: 10, status: 'pending', total: 2500 };
    const items = [
      { product_id: 1, quantity: 2 },
      { product_id: 2, quantity: 1 },
    ];

    it('returns null when the order does not exist', async () => {
      const { db } = createDbMock((sql) => (sql.includes('FROM orders') ? { first: undefined } : {}));
      const repo = new D1OrderRepository(db);

      expect(await repo.cancel(999)).toBeNull();
    });

    it('rejects with OrderNotCancellableError when the order is not pending', async () => {
      const { db, calls } = createDbMock((sql) =>
        sql.includes('FROM orders') ? { first: { ...pendingOrder, status: 'paid' } } : {}
      );
      const repo = new D1OrderRepository(db);

      const attempt = repo.cancel(10);

      await expect(attempt).rejects.toBeInstanceOf(OrderNotCancellableError);
      await expect(attempt).rejects.toMatchObject({ orderId: 10, status: 'paid' });
      expect(calls.every((c) => !c.sql.includes('UPDATE'))).toBe(true);
    });

    it('restores stock and marks the order cancelled in one batch', async () => {
      const cancelled = { ...pendingOrder, status: 'cancelled' };
      const { db, calls } = createDbMock((sql) => {
        if (sql.includes('FROM order_items')) return { results: items };
        if (sql.includes('FROM orders')) return { first: pendingOrder, results: [cancelled] };
        return {};
      });
      const repo = new D1OrderRepository(db);

      const result = await repo.cancel(10);

      expect(result).toEqual(cancelled);

      const restocks = calls.filter((c) => c.sql.includes('UPDATE products'));
      expect(restocks.map((c) => c.params)).toEqual([
        [10, 1, 10],
        [10, 2, 10],
      ]);
      expect(restocks[0].sql).toContain("o.status = 'pending'");

      const orderUpdate = calls.find((c) => c.sql.includes('UPDATE orders'));
      expect(orderUpdate?.sql).toContain("status = 'cancelled'");
      expect(orderUpdate?.sql).toContain("AND status = 'pending'");
      expect(orderUpdate?.params).toEqual([10]);

      const restockIndex = calls.findIndex((c) => c.sql.includes('UPDATE products'));
      const updateIndex = calls.findIndex((c) => c.sql.includes('UPDATE orders'));
      expect(restockIndex).toBeLessThan(updateIndex);
    });
  });
});
