-- Set random prices for all active products (in cents).
-- Prices are between 500 (5 ARS) and 50000 (500 ARS) cents.
-- Usage: npx wrangler d1 execute ecommerce-poc --local --file scripts/set-random-prices.sql

UPDATE products
SET price = ABS(RANDOM()) % 49500 + 500
WHERE is_active = 1;

SELECT id, name, price FROM products WHERE is_active = 1 ORDER BY id;