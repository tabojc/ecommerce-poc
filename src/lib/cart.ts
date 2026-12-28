export interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
}

export interface CartProduct {
  id: number;
  name: string;
  price: number;
}

const STORAGE_KEY = 'cart';

function isBrowser(): boolean {
  return typeof localStorage !== 'undefined';
}

function readCart(): CartItem[] {
  if (!isBrowser()) return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored) as CartItem[];
    }
  } catch {
    // Ignore parse errors, return empty
  }
  return [];
}

function writeCart(cart: CartItem[]): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Ignore quota errors
  }
}

export function getCart(): CartItem[] {
  return readCart();
}

export function addToCart(product: CartProduct, quantity = 1): void {
  const cart = readCart();
  const existing = cart.find((i) => i.productId === product.id);
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({ productId: product.id, name: product.name, price: product.price, quantity });
  }
  writeCart(cart);
  notifyCartUpdate();
}

export function removeFromCart(productId: number): void {
  const cart = readCart();
  const next = cart.filter((i) => i.productId !== productId);
  writeCart(next);
  notifyCartUpdate();
}

export function updateCartQuantity(productId: number, quantity: number): void {
  if (quantity <= 0) {
    removeFromCart(productId);
    return;
  }
  const cart = readCart();
  const existing = cart.find((i) => i.productId === productId);
  if (existing) {
    existing.quantity = quantity;
    writeCart(cart);
    notifyCartUpdate();
  }
}

export function clearCart(): void {
  writeCart([]);
  notifyCartUpdate();
}
export function notifyCartUpdate(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('cart-updated'));
  }
}
