import { test, expect, type Page } from '@playwright/test';

const SEEDED_CART = [
  { productId: 1, name: 'Remera', price: 1000, quantity: 2 },
  { productId: 2, name: 'Gorra', price: 500, quantity: 1 },
];

async function seedCart(page: Page, items: typeof SEEDED_CART): Promise<void> {
  await page.addInitScript((cart) => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, items);
}

test.describe('/checkout', () => {
  test('renders the cart summary from localStorage on the client', async ({ page }) => {
    await seedCart(page, SEEDED_CART);
    await page.goto('/checkout');

    // 2 x $10,00 + 1 x $5,00 = $25,00 (prices stored in cents)
    await expect(page.locator('#checkout-items')).toHaveText('3 producto(s)');
    await expect(page.locator('#checkout-total')).toContainText('25,00');
    await expect(page.locator('nav #cart-count')).toHaveText('3');
  });
});
