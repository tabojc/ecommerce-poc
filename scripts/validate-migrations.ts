/**
 * Deterministic migration validation for ecommerce-poc PoC.
 *
 * Applies migrations 001, 002, 003 sequentially to a fresh SQLite DB
 * and asserts the expected schema (tables, columns, indexes).
 *
 * Usage: npx tsx scripts/validate-migrations.ts
 * Requires: better-sqlite3 (add to devDependencies if needed) or use plain sqlite3 CLI.
 *
 * This script uses the sqlite3 CLI via execa-free shell-free approach is not possible
 * in pure TS without a driver. We fall back to calling sqlite3 CLI from shell.
 *
 * Exit codes: 0 = all assertions pass, non-zero = failure.
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(process.cwd());
const DB = '/tmp/opencode/validate-migrations.db';
// Timestamp of today's run (YYYYMMDD_HHMMSS)
const TIMESTAMP = process.env.RUN_TIMESTAMP || '20261214_000000';
const EXPECTED = {
  tables: [
    'products',
    'orders',
    'order_items',
    'delivery_zones',
    'order_status_history',
  ],
  orderColumns: [
    'id', 'customer_name', 'customer_email', 'customer_phone', 'shipping_address',
    'total', 'status', 'payment_provider', 'payment_id', 'created_at', 'updated_at',
    'payment_method', 'payment_reference', 'order_type', 'delivery_address',
    'delivery_zone_id', 'delivery_fee', 'notes',
  ],
  indexes: ['idx_orders_payment_reference', 'idx_orders_payment_method'],
};

function run(cmd: string): string {
  try {
    return execSync(cmd, { stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim();
  } catch (e) {
    console.error(`CMD FAILED: ${cmd}`);
    console.error((e as Error).message);
    process.exit(1);
  }
}

function assert(cond: boolean, msg: string): void {
  if (!cond) {
    console.error(`ASSERT FAILED: ${msg}`);
    process.exit(1);
  }
}

// Clean slate
try { fs.unlinkSync(DB); } catch { /* ignore */ }

// Apply migrations in order (timestamped names)
run(`sqlite3 ${DB} < ${ROOT}/migrations/20261214_001_initial.sql`);
run(`sqlite3 ${DB} < ${ROOT}/migrations/20261214_002_checkout_fields.sql`);
run(`sqlite3 ${DB} < ${ROOT}/migrations/20261214_003_restaurant.sql`);

// Assert tables exist
const tables = run(`sqlite3 ${DB} ".tables"`);
for (const t of EXPECTED.tables) {
  assert(tables.includes(t), `missing table: ${t}`);
}

// Assert orders columns
const cols = run(`sqlite3 ${DB} "PRAGMA table_info(orders);"`);
for (const c of EXPECTED.orderColumns) {
  assert(cols.includes(`|${c}|`), `missing column in orders: ${c}`);
}

// Assert indexes exist
const idx = run(`sqlite3 ${DB} "SELECT name FROM sqlite_master WHERE type='index';"`);
for (const i of EXPECTED.indexes) {
  assert(idx.includes(i), `missing index: ${i}`);
}

// Assert idempotency guard comment exists (run-once contract)
const m002 = fs.readFileSync(`${ROOT}/migrations/20261214_002_checkout_fields.sql`, 'utf8');
assert(m002.includes('Run once'), 'migration 002 should document run-once contract');

console.log('✅ All migration validations passed');
console.log(`   DB: ${DB}`);
console.log(`   Tables: ${EXPECTED.tables.join(', ')}`);
console.log(`   Run timestamp: ${TIMESTAMP}`);
