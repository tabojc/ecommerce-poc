import { addToCart, getCart, removeFromCart } from '../lib/cart';

class CartDrawer extends HTMLElement {
  private handleClick = (e: Event) => {
    const target = e.target as HTMLElement;
    const addBtn = target.closest('[data-add-to-cart]');
    if (addBtn) {
      const productId = Number(addBtn.getAttribute('data-add-to-cart'));
      addToCart({ id: productId, name: `Product ${productId}`, price: 0 }, 1);
    }
    const removeBtn = target.closest('[data-remove-from-cart]');
    if (removeBtn) {
      const productId = Number(removeBtn.getAttribute('data-remove-from-cart'));
      removeFromCart(productId);
    }
    this.render();
  };

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot?.addEventListener('click', this.handleClick);
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  disconnectedCallback() {
    this.shadowRoot?.removeEventListener('click', this.handleClick);
  }

  private render() {
    const items = getCart();
    if (!this.shadowRoot) return;
    this.shadowRoot.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center">
        <div class="absolute inset-0 bg-black bg-opacity-50" data-close></div>
        <div class="relative bg-white rounded-lg shadow-xl w-full max-w-md p-6">
          <h2 class="text-xl font-bold mb-4">Tu carrito</h2>
          <div class="space-y-4 max-h-96 overflow-y-auto">
            ${items.length === 0 ? '<p class="text-gray-500">Tu carrito está vacío</p>' : items.map(item => `
              <div class="flex items-center justify-between border-b pb-2">
                <span class="text-gray-700">${item.name} x${item.quantity}</span>
                <div class="flex items-center space-x-2">
                  <button data-remove-from-cart="${item.productId}" class="text-red-500 hover:text-red-700">✕</button>
                </div>
              </div>
            `).join('')}
          </div>
          <a href="/checkout" class="mt-4 block text-center w-full bg-brand-600 text-white py-2 rounded hover:bg-brand-700">Checkout</a>
        </div>
      </div>
    `;
  }
}

if (typeof window !== 'undefined' && !customElements.get('cart-drawer')) {
  customElements.define('cart-drawer', CartDrawer);
}

export {};
