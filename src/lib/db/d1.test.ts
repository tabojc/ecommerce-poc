import { describe, it, expect } from 'vitest';
import { D1ProductRepository, D1OrderRepository } from './d1';
import {
  InsufficientStockError,
  OrderNotCancellableError,
  type CheckoutInput,
  type OrderStatusHistory,
} from './interfaces';
import { InvalidOrderTransitionError, InvalidOrderActorError } from './transitions';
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
    const item = {
      id: 1,
      order_id: 10,
      product_id: 3,
      quantity: 2,
      price: 500,
      product_name: 'Pizza',
    };
    const { db, calls } = createDbMock(() => ({ results: [item] }));
    const repo = new D1OrderRepository(db);

    const items = await repo.getItemsByOrderId(10);

    expect(calls[0].params).toEqual([10]);
    expect(calls[0].sql).toContain('LEFT JOIN products');
    expect(items).toEqual([item]);
  });

  it('getById binds the order id and returns the order', async () => {
    const order = { id: 10, customer_email: 'ana@example.com', status: 'pending', total: 2500 };
    const { db, calls } = createDbMock(() => ({ first: order }));
    const repo = new D1OrderRepository(db);

    const result = await repo.getById(10);

    expect(calls[0].sql).toContain('SELECT * FROM orders WHERE id = ?');
    expect(calls[0].params).toEqual([10]);
    expect(result).toEqual(order);
  });

  describe('checkout', () => {
    const productRows = [
      { id: 1, price: 100, stock: 5 },
      { id: 2, price: 250, stock: 1 },
    ];

    const input = {
      customer_name: 'Ana',
      customer_email: 'ana@example.com',
      customer_phone: '0412-1234567',
      payment_method: 'pago_movil',
      payment_reference: '1234',
      items: [
        { product_id: 1, quantity: 2 },
        { product_id: 2, quantity: 1 },
      ],
    } satisfies CheckoutInput;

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
        if (sql.includes('SELECT id AS order_id'))
          return { results: [{ order_id: 10, total: 450, status: 'pending' }] };
        return {};
      });
      const repo = new D1OrderRepository(db);

      const result = await repo.checkout(input);

      expect(result).toEqual({ order_id: 10, total: 450, status: 'pending' });

      const batchCalls = calls.slice(1);
      const orderInsert = batchCalls.find((c) => c.sql.includes('INSERT INTO orders'));
      expect(orderInsert?.sql).toContain("'pending'");
      expect(orderInsert?.sql).not.toContain('payment_proof_url');
      expect(orderInsert?.params).toEqual([
        'Ana',
        'ana@example.com',
        '0412-1234567',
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
      const { db } = createDbMock((sql) =>
        sql.includes('FROM orders') ? { first: undefined } : {}
      );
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

  describe('updateStatus', () => {
    const pendingOrder = { id: 10, status: 'pending', total: 2500 };

    it('returns null when the order does not exist', async () => {
      const { db } = createDbMock((sql) =>
        sql.includes('FROM orders') ? { first: undefined } : {}
      );
      const repo = new D1OrderRepository(db);

      expect(await repo.updateStatus(999, 'payment_review', 'operator')).toBeNull();
    });

    it('rejects with InvalidOrderTransitionError for invalid transition', async () => {
      const { db, calls } = createDbMock((sql) =>
        sql.includes('FROM orders') ? { first: { ...pendingOrder, status: 'pending' } } : {}
      );
      const repo = new D1OrderRepository(db);

      const attempt = repo.updateStatus(10, 'in_kitchen', 'operator'); // pending → in_kitchen is invalid

      await expect(attempt).rejects.toBeInstanceOf(InvalidOrderTransitionError);
      await expect(attempt).rejects.toMatchObject({
        orderId: 10,
        fromStatus: 'pending',
        toStatus: 'in_kitchen',
      });
      expect(calls.every((c) => !c.sql.includes('INSERT INTO order_status_history'))).toBe(true);
      expect(calls.every((c) => !c.sql.includes('UPDATE orders'))).toBe(true);
    });

    it('rejects with InvalidOrderActorError for invalid actor', async () => {
      const { db, calls } = createDbMock((sql) =>
        sql.includes('FROM orders') ? { first: { ...pendingOrder, status: 'pending' } } : {}
      );
      const repo = new D1OrderRepository(db);

      const attempt = repo.updateStatus(10, 'payment_review', 'manager'); // invalid actor

      await expect(attempt).rejects.toBeInstanceOf(InvalidOrderActorError);
      await expect(attempt).rejects.toMatchObject({ orderId: 10, actor: 'manager' });
      expect(calls.every((c) => !c.sql.includes('INSERT INTO order_status_history'))).toBe(true);
    });

    it('allows pending → payment_review (operator) and writes history + updates status', async () => {
      const updatedOrder = { ...pendingOrder, status: 'payment_review' };
      const { db, calls } = createDbMock((sql) => {
        if (sql.includes('FROM orders')) return { first: pendingOrder, results: [updatedOrder] };
        return {};
      });
      const repo = new D1OrderRepository(db);

      const result = await repo.updateStatus(10, 'payment_review', 'operator', 'Payment received');

      expect(result).toEqual(updatedOrder);

      const historyInsert = calls.find((c) => c.sql.includes('INSERT INTO order_status_history'));
      expect(historyInsert?.params).toEqual([
        10,
        'pending',
        'payment_review',
        'Payment received',
        'operator',
      ]);

      const statusUpdate = calls.find((c) => c.sql.includes('UPDATE orders SET status'));
      expect(statusUpdate?.params).toEqual(['payment_review', 10]);

      const select = calls.find((c) => c.sql.includes('SELECT * FROM orders WHERE id'));
      expect(select?.params).toEqual([10]);
    });

    it('allows pending → cancelled (customer) without note', async () => {
      const updatedOrder = { ...pendingOrder, status: 'cancelled' };
      const { db, calls } = createDbMock((sql) => {
        if (sql.includes('FROM orders')) return { first: pendingOrder, results: [updatedOrder] };
        return {};
      });
      const repo = new D1OrderRepository(db);

      const result = await repo.updateStatus(10, 'cancelled', 'customer');

      expect(result).toEqual(updatedOrder);

      const historyInsert = calls.find((c) => c.sql.includes('INSERT INTO order_status_history'));
      expect(historyInsert?.params).toEqual([10, 'pending', 'cancelled', null, 'customer']);
    });

    it('allows paid → in_kitchen (kitchen)', async () => {
      const paidOrder = { ...pendingOrder, status: 'paid' };
      const updatedOrder = { ...paidOrder, status: 'in_kitchen' };
      const { db, calls } = createDbMock((sql) => {
        if (sql.includes('FROM orders')) return { first: paidOrder, results: [updatedOrder] };
        return {};
      });
      const repo = new D1OrderRepository(db);

      const result = await repo.updateStatus(10, 'in_kitchen', 'kitchen');

      expect(result).toEqual(updatedOrder);

      const historyInsert = calls.find((c) => c.sql.includes('INSERT INTO order_status_history'));
      expect(historyInsert?.params).toEqual([10, 'paid', 'in_kitchen', null, 'kitchen']);
    });

    it('allows full restaurant flow: paid → in_kitchen → ready → out_for_delivery → delivered', async () => {
      // Target statuses in order (starting from an order that is already 'paid')
      const targetStatuses = ['in_kitchen', 'ready', 'out_for_delivery', 'delivered'];
      const actors = ['kitchen', 'kitchen', 'operator', 'operator'];
      let fromStatus = 'paid';

      for (let i = 0; i < targetStatuses.length; i++) {
        const toStatus = targetStatuses[i];
        const actor = actors[i];

        const currentOrder = { ...pendingOrder, status: fromStatus };
        const updatedOrder = { ...currentOrder, status: toStatus };

        const { db, calls } = createDbMock((sql) => {
          if (sql.includes('FROM orders')) return { first: currentOrder, results: [updatedOrder] };
          return {};
        });
        const repo = new D1OrderRepository(db);

        const result = await repo.updateStatus(10, toStatus, actor);
        expect(result).toEqual(updatedOrder);

        const historyInsert = calls.find((c) => c.sql.includes('INSERT INTO order_status_history'));
        expect(historyInsert?.params).toEqual([10, fromStatus, toStatus, null, actor]);

        fromStatus = toStatus;
      }
    });
  });

  describe('getStatusHistory', () => {
    it('returns empty array when order has no history', async () => {
      const { db } = createDbMock(() => ({ results: [] }));
      const repo = new D1OrderRepository(db);

      const history = await repo.getStatusHistory(10);

      expect(history).toEqual([]);
    });

    it('returns history entries newest first with all fields', async () => {
      const historyRows: OrderStatusHistory[] = [
        {
          id: 3,
          order_id: 10,
          from_status: 'ready',
          to_status: 'out_for_delivery',
          note: 'Driver assigned',
          actor: 'operator',
          created_at: '2026-12-01 12:00:00',
        },
        {
          id: 2,
          order_id: 10,
          from_status: 'in_kitchen',
          to_status: 'ready',
          note: null,
          actor: 'kitchen',
          created_at: '2026-12-01 11:30:00',
        },
        {
          id: 1,
          order_id: 10,
          from_status: 'paid',
          to_status: 'in_kitchen',
          note: 'Started cooking',
          actor: 'kitchen',
          created_at: '2026-12-01 11:00:00',
        },
      ];
      const { db, calls } = createDbMock(() => ({ results: historyRows }));
      const repo = new D1OrderRepository(db);

      const history = await repo.getStatusHistory(10);

      expect(calls[0].params).toEqual([10]);
      expect(calls[0].sql).toContain('ORDER BY created_at DESC');
      expect(history).toEqual(historyRows);
    });
  });

  describe('listByStatus', () => {
    it('returns empty array when no orders have that status', async () => {
      const { db } = createDbMock(() => ({ results: [] }));
      const repo = new D1OrderRepository(db);

      const orders = await repo.listByStatus('in_kitchen');

      expect(orders).toEqual([]);
    });

    it('returns orders with that status newest first', async () => {
      const rows = [
        { id: 15, status: 'in_kitchen', total: 3000, created_at: '2026-12-01 12:00:00' },
        { id: 10, status: 'in_kitchen', total: 2500, created_at: '2026-12-01 11:00:00' },
      ];
      const { db, calls } = createDbMock(() => ({ results: rows }));
      const repo = new D1OrderRepository(db);

      const orders = await repo.listByStatus('in_kitchen');

      expect(calls[0].params).toEqual(['in_kitchen']);
      expect(calls[0].sql).toContain('status = ?');
      expect(calls[0].sql).toContain('ORDER BY created_at DESC');
      expect(orders).toEqual(rows);
    });
  });
});
