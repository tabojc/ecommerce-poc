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
  payment_method: string | null;  // NEW (002_checkout_fields.sql)
  payment_reference: string | null;  // NEW (002_checkout_fields.sql)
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
}

export class InsufficientStockError extends Error {
  constructor(
    public readonly productId: number,
    public readonly available: number,
  ) {
    super(`Insufficient stock for product ${productId}: available ${available}`);
    this.name = 'InsufficientStockError';
  }
}

export class OrderNotCancellableError extends Error {
  constructor(
    public readonly orderId: number,
    public readonly status: string,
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
  payment_method: string;
  payment_reference?: string;
}

export interface CheckoutResult {
  order_id: number;
  total: number;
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
    payment_method?: string;      // NEW
    payment_reference?: string;   // NEW
  }): Promise<Order>;
  getItemsByOrderId(orderId: number): Promise<OrderItem[]>;
  checkout(input: CheckoutInput): Promise<CheckoutResult>;
  listByEmail(email: string): Promise<Order[]>;
  /** Returns null when the order does not exist. Throws OrderNotCancellableError when it is not pending. */
  cancel(orderId: number): Promise<Order | null>;
}
