-- scripts/seed.sql
-- Multi-vertical demo seed: clothing + restaurant.
-- Idempotent: a row is inserted only when no product with the same name exists.
-- Prices are stored in cents, like the existing catalog data.
--
-- Usage (local):
--   npx wrangler d1 execute ecommerce-poc --local --file scripts/seed.sql
-- Usage (remote, requires explicit human authorization):
--   npx wrangler d1 execute ecommerce-poc --remote --file scripts/seed.sql
--
-- The same build serves both verticals: nothing here is hardcoded in application code.

-- Clothing vertical
WITH seed (name, description, price, stock, category) AS (
  VALUES
    ('Classic Cotton T-Shirt', 'Everyday 100% cotton tee', 1990, 40, 'clothing'),
    ('Slim Fit Jeans', 'Stretch denim, mid rise', 4590, 25, 'clothing'),
    ('Hoodie Cloudflare Blue', 'Fleece hoodie with kangaroo pocket', 3890, 20, 'clothing'),
    ('Canvas Sneakers', 'Low-top canvas sneakers', 5290, 15, 'clothing'),
    ('Baseball Cap', 'Adjustable cotton cap', 1790, 35, 'clothing'),
    ('Denim Jacket', 'Classic trucker jacket', 6990, 10, 'clothing')
)
INSERT INTO products (name, description, price, stock, category)
SELECT s.name, s.description, s.price, s.stock, s.category
FROM seed s
WHERE NOT EXISTS (SELECT 1 FROM products p WHERE p.name = s.name);

-- Restaurant vertical (starters, mains, drinks, desserts)
WITH seed (name, description, price, stock, category) AS (
  VALUES
    ('Tequeños (6 uds)', 'Palitos de queso blanco con salsa de la casa', 450, 50, 'starter'),
    ('Ensalada César', 'Lechuga romana, parmesano y crutones', 690, 30, 'starter'),
    ('Pabellón Criollo', 'Caraotas, arroz, carne mechada y tajadas', 1290, 25, 'main'),
    ('Arepa Reina Pepiada', 'Pollo, aguacate y mayonesa', 780, 40, 'main'),
    ('Pasta Alfredo', 'Fettuccine en salsa cremosa de parmesano', 1150, 20, 'main'),
    ('Parrilla Mixta', 'Res, pollo y chorizo con guarnición', 1890, 12, 'main'),
    ('Limonada Natural', 'Limón fresco, sin azúcar agregada', 350, 60, 'drink'),
    ('Malta Fría', 'Malta venezolana bien fría', 300, 60, 'drink'),
    ('Quesillo Casero', 'Flan de caramelo tradicional', 490, 20, 'dessert'),
    ('Torta Tres Leches', 'Bizcocho esponjoso con tres leches', 550, 15, 'dessert')
)
INSERT INTO products (name, description, price, stock, category)
SELECT s.name, s.description, s.price, s.stock, s.category
FROM seed s
WHERE NOT EXISTS (SELECT 1 FROM products p WHERE p.name = s.name);
