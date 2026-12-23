-- migrations/20261222_004_orders_status_check.sql
-- Rebuild `orders` so its CHECK constraint accepts the restaurant statuses
-- introduced by 003_restaurant.sql. D1 enforces foreign keys during migrations
-- and ignores PRAGMA foreign_keys = OFF, so dependent tables are copied to
-- backups, dropped before the parent, and rebuilt with their rows intact.
PRAGMA defer_foreign_keys = true;

CREATE TABLE orders_new (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name    TEXT    NOT NULL,
    customer_email   TEXT    NOT NULL,
    customer_phone   TEXT,
    shipping_address TEXT,
    total            INTEGER NOT NULL CHECK (total >= 0),
    status           TEXT    NOT NULL DEFAULT 'pending'
                     CHECK (status IN (
                       'pending', 'payment_review', 'paid', 'in_kitchen', 'ready',
                       'out_for_delivery', 'shipped', 'delivered', 'cancelled', 'rejected'
                     )),
    payment_provider TEXT,
    payment_id       TEXT,
    created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
    payment_method   TEXT,
    payment_reference TEXT,
    order_type       TEXT NOT NULL DEFAULT 'pickup',
    delivery_address TEXT,
    delivery_zone_id INTEGER,
    delivery_fee     INTEGER NOT NULL DEFAULT 0,
    notes            TEXT
);

INSERT INTO orders_new (
    id, customer_name, customer_email, customer_phone, shipping_address, total, status,
    payment_provider, payment_id, created_at, updated_at, payment_method, payment_reference,
    order_type, delivery_address, delivery_zone_id, delivery_fee, notes
)
SELECT
    id, customer_name, customer_email, customer_phone, shipping_address, total, status,
    payment_provider, payment_id, created_at, updated_at, payment_method, payment_reference,
    order_type, delivery_address, delivery_zone_id, delivery_fee, notes
FROM orders;

-- Preserve dependent rows while the parent table is rebuilt.
CREATE TABLE order_items_backup AS SELECT * FROM order_items;
CREATE TABLE order_status_history_backup AS SELECT * FROM order_status_history;

DROP TABLE order_items;
DROP TABLE order_status_history;
DROP TABLE orders;

ALTER TABLE orders_new RENAME TO orders;

CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created ON orders(created_at);
CREATE INDEX idx_orders_payment_reference ON orders(payment_reference);
CREATE INDEX idx_orders_payment_method ON orders(payment_method);
CREATE INDEX idx_orders_order_type ON orders(order_type);
CREATE INDEX idx_orders_delivery_zone ON orders(delivery_zone_id);

CREATE TRIGGER trg_orders_updated_at
    AFTER UPDATE ON orders
BEGIN
    UPDATE orders SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TABLE order_items (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id   INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity   INTEGER NOT NULL CHECK (quantity > 0),
    price      INTEGER NOT NULL CHECK (price >= 0),
    FOREIGN KEY (order_id)   REFERENCES orders(id)   ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE order_status_history (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id   INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    from_status TEXT,
    to_status  TEXT NOT NULL,
    note       TEXT,
    actor      TEXT NOT NULL CHECK (actor IN ('customer','operator','kitchen','system')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO order_items (id, order_id, product_id, quantity, price)
SELECT id, order_id, product_id, quantity, price FROM order_items_backup;

INSERT INTO order_status_history (id, order_id, from_status, to_status, note, actor, created_at)
SELECT id, order_id, from_status, to_status, note, actor, created_at FROM order_status_history_backup;

DROP TABLE order_items_backup;
DROP TABLE order_status_history_backup;

CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);
CREATE INDEX idx_order_status_history_order ON order_status_history(order_id);
CREATE INDEX idx_order_status_history_created ON order_status_history(created_at);
