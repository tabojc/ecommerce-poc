// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { D1OrderRepository } from './d1';

const MIGRATIONS_DIR = path.join(process.cwd(), 'migrations');

function applyMigrations(db: DatabaseSync): void {
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  db.exec('PRAGMA foreign_keys = ON;');
  for (const file of files) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    db.exec('BEGIN;');
    db.exec(sql);
    db.exec('COMMIT;');
  }
}

type SqlValue = string | number | bigint | null | Uint8Array;

type Statement = {
  __sql: string;
  __params: SqlValue[];
  bind: (...params: SqlValue[]) => Statement;
  all: () => Promise<{ results: unknown[] }>;
  first: () => Promise<unknown>;
  run: () => Promise<{ success: true }>;
  execute: () => { results?: unknown[] };
};

function createSqliteD1(db: DatabaseSync): D1Database {
  const makeStatement = (sql: string, params: SqlValue[] = []): Statement => {
    const statement: Statement = {
      __sql: sql,
      __params: params,
      bind: (...nextParams) => makeStatement(sql, nextParams),
      all: async () => ({ results: db.prepare(sql).all(...params) as unknown[] }),
      first: async () => db.prepare(sql).get(...params) ?? null,
      run: async () => {
        db.prepare(sql).run(...params);
        return { success: true };
      },
      execute: () => {
        const prepared = db.prepare(sql);
        if (/^\s*select/i.test(sql)) {
          return { results: prepared.all(...params) as unknown[] };
        }
        prepared.run(...params);
        return {};
      },
    };
    return statement;
  };

  return {
    prepare: (sql: string) => makeStatement(sql),
    batch: async (statements: Statement[]) => {
      db.exec('BEGIN;');
      try {
        const results = statements.map((statement) => statement.execute());
        db.exec('COMMIT;');
        return results;
      } catch (error) {
        db.exec('ROLLBACK;');
        throw error;
      }
    },
  } as unknown as D1Database;
}

describe('D1OrderRepository.checkout against migrated SQLite', () => {
  let sqlite: DatabaseSync;
  let repo: D1OrderRepository;

  beforeEach(() => {
    sqlite = new DatabaseSync(':memory:');
    applyMigrations(sqlite);
    sqlite.exec(`
      INSERT INTO products (id, name, price, stock, category)
      VALUES
        (1, 'Pizza', 1000, 5, 'main'),
        (2, 'Gaseosa', 500, 3, 'drink');
    `);
    repo = new D1OrderRepository(createSqliteD1(sqlite));
  });

  afterEach(() => {
    sqlite.close();
  });

  it('creates a pending G1 order with items and server-side total', async () => {
    const result = await repo.checkout({
      customer_name: 'Ana',
      customer_email: 'ana@example.com',
      customer_phone: '0412-1234567',
      payment_method: 'pago_movil',
      payment_reference: 'OP-123',
      items: [
        { product_id: 1, quantity: 2 },
        { product_id: 2, quantity: 1 },
      ],
    });

    expect(result).toEqual({ order_id: 1, total: 2500, status: 'pending' });

    const order = sqlite.prepare('SELECT * FROM orders WHERE id = ?').get(1) as Record<
      string,
      unknown
    >;
    expect(order).toMatchObject({
      customer_name: 'Ana',
      customer_email: 'ana@example.com',
      customer_phone: '0412-1234567',
      total: 2500,
      status: 'pending',
      payment_method: 'pago_movil',
      payment_reference: 'OP-123',
      order_type: 'pickup',
      delivery_fee: 0,
    });

    const items = sqlite
      .prepare('SELECT product_id, quantity, price FROM order_items WHERE order_id = ?')
      .all(1);
    expect(items).toEqual([
      { product_id: 1, quantity: 2, price: 1000 },
      { product_id: 2, quantity: 1, price: 500 },
    ]);

    const stock = sqlite.prepare('SELECT id, stock FROM products ORDER BY id').all();
    expect(stock).toEqual([
      { id: 1, stock: 3 },
      { id: 2, stock: 2 },
    ]);
  });
});
