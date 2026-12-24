import {
  InsufficientStockError,
  OrderNotCancellableError,
  type Product,
  type Order,
  type OrderItem,
  type OrderStatusHistory,
  type ProductRepository,
  type OrderRepository,
  type CheckoutInput,
  type CheckoutResult,
} from './interfaces';
import { validateStatusChange } from './transitions';

export class D1ProductRepository implements ProductRepository {
  constructor(private db: D1Database) {}

  async getAll(): Promise<Product[]> {
    const result = await this.db
      .prepare('SELECT * FROM products WHERE is_active = 1 ORDER BY created_at DESC')
      .all();
    return result.results as unknown as Product[];
  }

  async getById(id: number): Promise<Product | null> {
    const result = await this.db
      .prepare('SELECT * FROM products WHERE id = ? AND is_active = 1')
      .bind(id)
      .first();
    return result as unknown as Product | null;
  }

  async getByCategory(category: string): Promise<Product[]> {
    const result = await this.db
      .prepare(
        'SELECT * FROM products WHERE category = ? AND is_active = 1 ORDER BY created_at DESC'
      )
      .bind(category)
      .all();
    return result.results as unknown as Product[];
  }

  async create(data: {
    name: string;
    description?: string | null;
    price: number;
    stock?: number;
    image_url?: string | null;
    image_r2_key?: string | null;
    category?: string | null;
  }): Promise<Product> {
    const result = await this.db
      .prepare(
        `INSERT INTO products (name, description, price, stock, image_url, image_r2_key, category)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         RETURNING *`
      )
      .bind(
        data.name,
        data.description ?? null,
        data.price,
        data.stock ?? 0,
        data.image_url ?? null,
        data.image_r2_key ?? null,
        data.category ?? null
      )
      .first();
    return result as unknown as Product;
  }

  async update(
    id: number,
    data: {
      name?: string;
      description?: string | null;
      price?: number;
      stock?: number;
      image_url?: string | null;
      image_r2_key?: string | null;
      category?: string | null;
      is_active?: number;
    }
  ): Promise<Product | null> {
    const existing = await this.db.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();

    if (!existing) return null;

    const current = existing as unknown as Product;

    await this.db
      .prepare(
        `UPDATE products SET
          name = ?,
          description = ?,
          price = ?,
          stock = ?,
          image_url = ?,
          image_r2_key = ?,
          category = ?,
          is_active = ?
        WHERE id = ?`
      )
      .bind(
        data.name ?? current.name,
        data.description ?? current.description,
        data.price ?? current.price,
        data.stock ?? current.stock,
        data.image_url ?? current.image_url,
        data.image_r2_key ?? current.image_r2_key,
        data.category ?? current.category,
        data.is_active ?? current.is_active,
        id
      )
      .run();

    const updated = await this.db.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
    return updated as unknown as Product | null;
  }

  async delete(id: number): Promise<Product | null> {
    const existing = await this.db.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();

    if (!existing) return null;

    await this.db.prepare('UPDATE products SET is_active = 0 WHERE id = ?').bind(id).run();

    const updated = await this.db.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
    return updated as unknown as Product | null;
  }
}

export class D1OrderRepository implements OrderRepository {
  constructor(private db: D1Database) {}

  async create(data: {
    customer_name: string;
    customer_email: string;
    customer_phone?: string;
    shipping_address?: string;
    total: number;
    status?: string;
    payment_provider?: string;
    payment_id?: string;
    payment_method?: string; // NEW
    payment_reference?: string; // NEW
  }): Promise<Order> {
    const status = data.status ?? 'pending';
    const result = await this.db
      .prepare(
        `INSERT INTO orders (customer_name, customer_email, customer_phone, shipping_address, total, status, payment_provider, payment_id, payment_method, payment_reference)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING *`
      )
      .bind(
        data.customer_name,
        data.customer_email,
        data.customer_phone ?? null,
        data.shipping_address ?? null,
        data.total,
        status,
        data.payment_provider ?? null,
        data.payment_id ?? null,
        data.payment_method ?? null,
        data.payment_reference ?? null
      )
      .first();
    return result as unknown as Order;
  }

  async getItemsByOrderId(orderId: number): Promise<OrderItem[]> {
    const result = await this.db
      .prepare('SELECT * FROM order_items WHERE order_id = ?')
      .bind(orderId)
      .all();
    return result.results as unknown as OrderItem[];
  }

  async checkout(input: CheckoutInput): Promise<CheckoutResult> {
    // Aggregate duplicate product lines so stock is validated once per product.
    const quantities = new Map<number, number>();
    for (const item of input.items) {
      quantities.set(item.product_id, (quantities.get(item.product_id) ?? 0) + item.quantity);
    }

    const ids = [...quantities.keys()];
    const placeholders = ids.map(() => '?').join(', ');
    const rows = await this.db
      .prepare(
        `SELECT id, price, stock FROM products WHERE id IN (${placeholders}) AND is_active = 1`
      )
      .bind(...ids)
      .all();

    const products = new Map(
      (rows.results as unknown as { id: number; price: number; stock: number }[]).map((p) => [
        p.id,
        p,
      ])
    );

    // Determine status and notes based on payment method
    const electronicMethods = ['pago_movil', 'zelle', 'transfer'];
    const paymentMethod = input.payment_method;
    const status = electronicMethods.includes(paymentMethod) ? 'payment_review' : 'pending';

    let notes: string | undefined;
    if (['tarjeta_debito', 'tarjeta_credito'].includes(paymentMethod)) {
      notes = typeof input.notes === 'string' && input.notes.trim() ? input.notes.trim() : `Tarjeta ${paymentMethod}`;
    } else if (paymentMethod === 'cash') {
      notes = 'Cash on delivery';
    } else if (paymentMethod === 'transfer') {
      notes = `Transferencia referencia: ${input.payment_reference ?? ''}`;
    }

    let deliveryZoneId: number | undefined = undefined;
    let deliveryFee = 0;
    if (input.delivery_zone_id !== undefined && input.delivery_fee !== undefined) {
      deliveryZoneId = input.delivery_zone_id;
      deliveryFee = input.delivery_fee;
    }

    let paymentProofUrl: string | undefined = undefined;
    if (typeof input.payment_proof_url === 'string' && input.payment_proof_url.trim()) {
      paymentProofUrl = input.payment_proof_url.trim();
    }

    // Compute total and validate stock in one pass
    let total = 0;
    const computedLines = [...quantities.entries()].map(([productId, quantity]) => {
      const product = products.get(productId);
      if (!product || product.stock < quantity) {
        throw new InsufficientStockError(productId, product?.stock ?? 0);
      }
      total += product.price * quantity;
      return { product_id: productId, quantity, price: product.price };
    });

    const statements = [
      this.db
        .prepare(
          `INSERT INTO orders (
            customer_name, customer_email, customer_phone, shipping_address,
            total, status, payment_method, payment_reference,
            payment_proof_url, notes, order_type, delivery_zone_id, delivery_fee
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          input.customer_name,
          input.customer_email,
          input.customer_phone ?? null,
          input.shipping_address ?? null,
          total,
          status,
          input.payment_method,
          input.payment_reference ?? null,
          paymentProofUrl === undefined ? undefined : paymentProofUrl,
          notes,
          typeof input.order_type === 'string' ? input.order_type : 'pickup',
          deliveryZoneId ?? null,
          deliveryFee ?? 0
        ),
      ...computedLines.map((line) =>
        this.db
          .prepare(
            `INSERT INTO order_items (order_id, product_id, quantity, price)
             SELECT id, ?, ?, ? FROM orders WHERE id = (SELECT MAX(id) FROM orders)`
          )
          .bind(line.product_id, line.quantity, line.price)
      ),
      ...computedLines.map((line) =>
        this.db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').bind(line.quantity, line.product_id)
      ),
      this.db.prepare(
        'SELECT id AS order_id, total, status FROM orders WHERE id = (SELECT MAX(id) FROM orders)'
      ),
    ];

    // One D1 batch = one transaction: order + items + stock all commit or none do.
    const results = await this.db.batch(statements);
    const last = results[results.length - 1] as unknown as { results?: CheckoutResult[] };
    const summary = last.results?.[0];
    if (!summary) {
      throw new Error('Checkout did not return an order summary');
    }
    return summary as CheckoutResult;
  }

  async listByEmail(email: string): Promise<Order[]> {
    const result = await this.db
      .prepare('SELECT * FROM orders WHERE customer_email = ? ORDER BY created_at DESC')
      .bind(email)
      .all();
    return result.results as unknown as Order[];
  }

  async cancel(orderId: number): Promise<Order | null> {
    const order = (await this.db
      .prepare('SELECT * FROM orders WHERE id = ?')
      .bind(orderId)
      .first()) as unknown as Order | null;

    if (!order) return null;
    if (order.status !== 'pending') {
      throw new OrderNotCancellableError(orderId, order.status);
    }

    const items = await this.db
      .prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?')
      .bind(orderId)
      .all();

    const statements = [
      // Restock only while the order is still pending, so a concurrent double-cancel cannot restock twice.
      ...(items.results as unknown as { product_id: number; quantity: number }[]).map((item) =>
        this.db
          .prepare(
            `UPDATE products
             SET stock = stock + (SELECT oi.quantity FROM order_items oi WHERE oi.order_id = ? AND oi.product_id = products.id)
             WHERE id = ? AND EXISTS (SELECT 1 FROM orders o WHERE o.id = ? AND o.status = 'pending')`
          )
          .bind(orderId, item.product_id, orderId)
      ),
      this.db
        .prepare("UPDATE orders SET status = 'cancelled' WHERE id = ? AND status = 'pending'")
        .bind(orderId),
      this.db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId),
    ];

    const results = await this.db.batch(statements);
    const last = results[results.length - 1] as unknown as { results?: Order[] };
    const updated = last.results?.[0];
    if (!updated || updated.status !== 'cancelled') {
      throw new OrderNotCancellableError(orderId, updated?.status ?? order.status);
    }
    return updated;
  }

  async updateStatus(
    orderId: number,
    toStatus: string,
    actor: string,
    note?: string
  ): Promise<Order | null> {
    const order = (await this.db
      .prepare('SELECT * FROM orders WHERE id = ?')
      .bind(orderId)
      .first()) as unknown as Order | null;

    if (!order) return null;

    validateStatusChange(orderId, order.status, toStatus, actor);

    const statements = [
      this.db
        .prepare(
          `INSERT INTO order_status_history (order_id, from_status, to_status, note, actor)
           VALUES (?, ?, ?, ?, ?)`
        )
        .bind(orderId, order.status, toStatus, note ?? null, actor),
      this.db.prepare('UPDATE orders SET status = ? WHERE id = ?').bind(toStatus, orderId),
      this.db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId),
    ];

    const results = await this.db.batch(statements);
    const last = results[results.length - 1] as unknown as { results?: Order[] };
    return (last.results?.[0] as unknown as Order) ?? null;
  }

  async getStatusHistory(orderId: number): Promise<OrderStatusHistory[]> {
    const result = await this.db
      .prepare('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at DESC')
      .bind(orderId)
      .all();
    return result.results as unknown as OrderStatusHistory[];
  }

  async listByStatus(status: string): Promise<Order[]> {
    const result = await this.db
      .prepare('SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC')
      .bind(status)
      .all();
    return result.results as unknown as Order[];
  }

  async getOrderStatus(orderId: number): Promise<string | null> {
    const result = await this.db
      .prepare('SELECT status FROM orders WHERE id = ?')
      .bind(orderId)
      .first();
    return (result as unknown as { status: string } | null)?.status ?? null;
  }
}
