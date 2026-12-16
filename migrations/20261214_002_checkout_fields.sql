-- migrations/20261214_002_checkout_fields.sql
-- Gate 1: Payment fields for checkout (clean schema for T2)
-- Adds payment_method + payment_reference. Keeps legacy fields for backward compat.
-- NOTE: Run once (wrangler D1 tracks migrations). Manual re-run on existing DB will fail on ALTER TABLE.
-- For local re-test: drop DB or use fresh file.

-- Add new payment columns to orders
ALTER TABLE orders ADD COLUMN payment_method TEXT;
ALTER TABLE orders ADD COLUMN payment_reference TEXT;

-- Create index for payment lookups
CREATE INDEX IF NOT EXISTS idx_orders_payment_reference ON orders(payment_reference);
CREATE INDEX IF NOT EXISTS idx_orders_payment_method ON orders(payment_method);

-- Note: legacy columns payment_provider, payment_id kept for backward compatibility
-- They will be deprecated after migration of existing data (if any).
-- Do NOT drop them yet — a future 004_cleanup.sql can handle that post-MVP.
