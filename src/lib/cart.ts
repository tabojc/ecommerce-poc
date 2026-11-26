export interface CartItem {
  productId: number;
  quantity: number;
}

const cart: CartItem[] = [];

export function getCart() {
  return cart;
}

export function addToCart(productId: number, quantity = 1) {
  const existing = cart.find((i) => i.productId === productId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({ productId, quantity });
  }
}

export function removeFromCart(productId: number) {
  const idx = cart.findIndex((i) => i.productId === productId);
  if (idx > -1) cart.splice(idx, 1);
}

export function updateCartQuantity(productId: number, quantity: number) {
  const existing = cart.find((i) => i.productId === productId);
  if (existing) existing.quantity = quantity;
}