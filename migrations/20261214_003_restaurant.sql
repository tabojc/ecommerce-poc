-- migrations/20261214_003_restaurant.sql
-- Gate 2: Restaurant vertical extensions
-- Adds order_type, delivery zones, audit trail, canonical states

-- Extend orders with restaurant-specific fields
ALTER TABLE orders ADD COLUMN order_type TEXT NOT NULL DEFAULT 'pickup';
ALTER TABLE orders ADD COLUMN delivery_address TEXT;
ALTER TABLE orders ADD COLUMN delivery_zone_id INTEGER;
ALTER TABLE orders ADD COLUMN delivery_fee INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN notes TEXT;

-- Add indexes for restaurant queries
CREATE INDEX IF NOT EXISTS idx_orders_order_type ON orders(order_type);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_zone ON orders(delivery_zone_id);

-- Delivery zones table
CREATE TABLE IF NOT EXISTS delivery_zones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  fee INTEGER NOT NULL CHECK (fee >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1))
);

-- Order status history (audit trail) — pattern from banking-reconciliation
CREATE TABLE IF NOT EXISTS order_status_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  note TEXT,
  actor TEXT NOT NULL CHECK (actor IN ('customer','operator','kitchen','system')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_order_status_history_order ON order_status_history(order_id);
CREATE INDEX IF NOT EXISTS idx_order_status_history_created ON order_status_history(created_at);

-- Canonical states (documented here, enforced in transitions.ts + tests, NOT in DB CHECK):
-- pending → payment_review → paid → in_kitchen → ready → out_for_delivery → delivered
--                                                    ↘ cancelled | rejected
--
-- DECISION: SQLite doesn't support ALTER CHECK. Options considered:
--   A) Recreate table with new CHECK (requires PRAGMA foreign_keys=OFF, data copy, risky in D1 Worker)
--   B) Validate in application layer (transitions.ts) + unit tests
-- CHOSEN: Option B for MVP. Rationale:
--   - transitions.ts already exists (T6) and owns canonical transition logic
--   - Unit tests (T6, T7, T8, T9) cover every valid/invalid transition
--   - DB-level CHECK can be added when migrating to PostgreSQL in Phase 2
--   - Debt tracked in docs/incidents.md — "SQLite CHECK constraint for order status"
--
-- Legacy CHECK on orders.status remains as-is ('pending','paid','shipped','delivered','cancelled')
-- New states (payment_review, in_kitchen, ready, out_for_delivery) validated in app layer only.