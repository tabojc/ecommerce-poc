import { describe, it, expect, beforeEach } from 'vitest';
import { getCart, addToCart, removeFromCart, updateCartQuantity, clearCart } from './cart';

// Mock localStorage is handled in vitest.setup.ts

const product = (id: number, price = 1000) => ({ id, name: `Product ${id}`, price });

describe('cart.ts', () => {
  beforeEach(() => {
    localStorage.clear();
    clearCart(); // Reset persisted cart
  });

  describe('getCart', () => {
    it('returns empty array initially', () => {
      expect(getCart()).toEqual([]);
    });
  });

  describe('addToCart', () => {
    it('adds a new product to cart', () => {
      addToCart(product(1), 2);
      const cart = getCart();
      expect(cart).toHaveLength(1);
      expect(cart[0]).toEqual({ productId: 1, name: 'Product 1', price: 1000, quantity: 2 });
    });

    it('increments quantity if product already exists', () => {
      addToCart(product(1), 1);
      addToCart(product(1), 3);
      const cart = getCart();
      expect(cart).toHaveLength(1);
      expect(cart[0].quantity).toBe(4);
    });

    it('adds multiple different products', () => {
      addToCart(product(1), 1);
      addToCart(product(2), 2);
      const cart = getCart();
      expect(cart).toHaveLength(2);
      expect(cart.find((item) => item.productId === 1)?.quantity).toBe(1);
      expect(cart.find((item) => item.productId === 2)?.quantity).toBe(2);
    });

    it('defaults quantity to 1 when not specified', () => {
      addToCart(product(1));
      const cart = getCart();
      expect(cart[0].quantity).toBe(1);
    });
  });

  describe('removeFromCart', () => {
    it('removes existing product from cart', () => {
      addToCart(product(1), 2);
      addToCart(product(2), 1);
      removeFromCart(1);
      const cart = getCart();
      expect(cart).toHaveLength(1);
      expect(cart[0].productId).toBe(2);
    });

    it('does nothing if product not in cart', () => {
      addToCart(product(1), 1);
      removeFromCart(999);
      const cart = getCart();
      expect(cart).toHaveLength(1);
      expect(cart[0].productId).toBe(1);
    });

    it('empties cart when last item removed', () => {
      addToCart(product(1), 1);
      removeFromCart(1);
      expect(getCart()).toHaveLength(0);
    });
  });

  describe('updateCartQuantity', () => {
    it('updates quantity of existing product', () => {
      addToCart(product(1), 1);
      updateCartQuantity(1, 5);
      const cart = getCart();
      expect(cart[0].quantity).toBe(5);
    });

    it('does nothing if product not in cart', () => {
      addToCart(product(1), 1);
      updateCartQuantity(999, 10);
      const cart = getCart();
      expect(cart[0].quantity).toBe(1);
    });

    it('allows setting quantity to any positive number', () => {
      addToCart(product(1), 1);
      updateCartQuantity(1, 100);
      expect(getCart()[0].quantity).toBe(100);
    });
  });

  describe('localStorage persistence', () => {
    it('persists cart to localStorage on add', () => {
      addToCart(product(1), 2);
      const stored = localStorage.getItem('cart');
      expect(stored).toBeTruthy();
      const parsed = JSON.parse(stored as string);
      expect(parsed).toEqual([{ productId: 1, name: 'Product 1', price: 1000, quantity: 2 }]);
    });

    it('persists cart to localStorage on remove', () => {
      addToCart(product(1), 2);
      addToCart(product(2), 1);
      removeFromCart(1);
      const stored = localStorage.getItem('cart');
      const parsed = JSON.parse(stored as string);
      expect(parsed).toEqual([{ productId: 2, name: 'Product 2', price: 1000, quantity: 1 }]);
    });

    it('persists cart to localStorage on update', () => {
      addToCart(product(1), 1);
      updateCartQuantity(1, 5);
      const stored = localStorage.getItem('cart');
      const parsed = JSON.parse(stored as string);
      expect(parsed).toEqual([{ productId: 1, name: 'Product 1', price: 1000, quantity: 5 }]);
    });
  });

  describe('localStorage persistence', () => {
    it('persists cart to localStorage on add', () => {
      addToCart(product(1), 2);
      const stored = localStorage.getItem('cart');
      expect(stored).toBeTruthy();
      const parsed = JSON.parse(stored as string);
      expect(parsed).toEqual([{ productId: 1, name: 'Product 1', price: 1000, quantity: 2 }]);
    });

    it('persists cart to localStorage on remove', () => {
      addToCart(product(1), 2);
      addToCart(product(2), 1);
      removeFromCart(1);
      const stored = localStorage.getItem('cart');
      const parsed = JSON.parse(stored as string);
      expect(parsed).toEqual([{ productId: 2, name: 'Product 2', price: 1000, quantity: 1 }]);
    });

    it('persists cart to localStorage on update', () => {
      addToCart(product(1), 1);
      updateCartQuantity(1, 5);
      const stored = localStorage.getItem('cart');
      const parsed = JSON.parse(stored as string);
      expect(parsed).toEqual([{ productId: 1, name: 'Product 1', price: 1000, quantity: 5 }]);
    });
  });
});
