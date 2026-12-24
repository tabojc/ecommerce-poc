export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  image_url: string | null;
  image_r2_key: string | null;
  category: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  shipping_address: string | null;
  total: number;
  status: string;
  payment_provider: string | null;
  payment_id: string | null;
  payment_method: string | null; // NEW (002_checkout_fields.sql)
  payment_reference: string | null; // NEW (002_checkout_fields.sql)
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  price: number;
}

export interface ProductRepository {
  getAll(): Promise<Product[]>;
  getById(id: number): Promise<Product | null>;
  getByCategory(category: string): Promise<Product[]>;
  create(data: {
    name: string;
    description?: string | null;
    price: number;
    stock?: number;
    image_url?: string | null;
    image_r2_key?: string | null;
    category?: string | null;
  }): Promise<Product>;
  update(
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
  ): Promise<Product | null>;
  delete(id: number): Promise<Product | null>;
}

export class InsufficientStockError extends Error {
  constructor(
    public readonly productId: number,
    public readonly available: number
  ) {
    super(`Insufficient stock for product ${productId}: available ${available}`);
    this.name = 'InsufficientStockError';
  }
}

export class OrderNotCancellableError extends Error {
  constructor(
    public readonly orderId: number,
    public readonly status: string
  ) {
    super(`Order ${orderId} cannot be cancelled from status ${status}`);
    this.name = 'OrderNotCancellableError';
  }
}

export interface CheckoutItemInput {
  product_id: number;
  quantity: number;
}

export interface CheckoutInput {
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  shipping_address?: string;
  items: CheckoutItemInput[];
  payment_method: string; // required
  payment_reference?: string; // required for electronic methods
  payment_proof_url?: string; // optional, for R2 upload
  notes?: string; // for card type or cash note
  order_type: 'pickup' | 'delivery'; // delivery toggle
  delivery_zone_id?: number; // delivery zone id
  delivery_fee?: number; // delivery fee
}

export interface CheckoutResult {
  order_id: number;
  total: number;
  status: string;
}

export interface OrderStatusHistory {
  id: number;
  order_id: number;
  from_status: string | null;
  to_status: string;
  note: string | null;
  actor: 'customer' | 'operator' | 'kitchen' | 'system';
  created_at: string;
}

export interface OrderRepository {
  create(data: {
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
  }): Promise<Order>;
  getItemsByOrderId(orderId: number): Promise<OrderItem[]>;
  checkout(input: CheckoutInput): Promise<CheckoutResult>;
  listByEmail(email: string): Promise<Order[]>;
  cancel(orderId: number): Promise<Order | null>;
  /** Updates order status with audit trail. Returns null when the order does not exist. */
  updateStatus(
    orderId: number,
    toStatus: string,
    actor: string,
    note?: string
  ): Promise<Order | null>;
  /** Returns the status history for an order, newest first. */
  getStatusHistory(orderId: number): Promise<OrderStatusHistory[]>;
  /** Returns orders filtered by status, newest first. */
  listByStatus(status: string): Promise<Order[]>;
  /** Returns the current status of an order, or null if not found. */
  getOrderStatus(orderId: number): Promise<string | null>;
}