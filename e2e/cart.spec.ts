import { test, expect, type Page } from '@playwright/test';

const SEEDED_CART = [
  { productId: 1, name: 'Remera', price: 1000, quantity: 2 },
  { productId: 2, name: 'Gorra', price: 500, quantity: 1 },
];

async function seedCart(page: Page, items: typeof SEEDED_CART): Promise<void> {
  // Seed only when no cart is stored yet, so reloads keep mutations (persistence check).
  await page.addInitScript((cart) => {
    if (!localStorage.getItem('cart')) {
      localStorage.setItem('cart', JSON.stringify(cart));
    }
  }, items);
}

test.describe('/cart', () => {
  test('shows empty state when cart is empty', async ({ page }) => {
    await page.goto('/cart');

    await expect(page.getByRole('heading', { name: 'Tu Carrito', exact: true })).toBeVisible();
    await expect(page.getByText('Tu carrito está vacío')).toBeVisible();
  });

  test('renders seeded items, updates totals on quantity change/remove, and persists across reload', async ({
    page,
  }) => {
    await seedCart(page, SEEDED_CART);
    await page.goto('/cart');

    await expect(page.getByText('Remera')).toBeVisible();
    await expect(page.getByText('Gorra')).toBeVisible();
    await expect(page.locator('#total-items')).toHaveText('3');
    // 2 x 1000 + 1 x 500 = 2500 cents = $ 25,00 ARS
    await expect(page.locator('#subtotal')).toContainText('25,00');

    // Increase quantity of product 1: 2 -> 3 (total 4 items, $ 35,00)
    await page.locator('button[data-action="increase"][data-product-id="1"]').click();
    await expect(page.locator('#total-items')).toHaveText('4');
    await expect(page.locator('#subtotal')).toContainText('35,00');

    // Persistence across a full reload (localStorage-backed cart)
    await page.reload();
    await expect(page.locator('#total-items')).toHaveText('4');
    await expect(page.locator('#subtotal')).toContainText('35,00');

    // Decrease quantity of product 1: 3 -> 2 (total 3 items, $ 25,00)
    await page.locator('button[data-action="decrease"][data-product-id="1"]').click();
    await expect(page.locator('#total-items')).toHaveText('3');
    await expect(page.locator('#subtotal')).toContainText('25,00');

    // Remove product 2 (total 2 items, $ 20,00)
    await page.locator('button[data-action="remove"][data-product-id="2"]').click();
    await expect(page.getByText('Gorra')).toHaveCount(0);
    await expect(page.locator('#subtotal')).toContainText('20,00');

    // Remove last product -> back to empty state
    await page.locator('button[data-action="remove"][data-product-id="1"]').click();
    await expect(page.getByText('Tu carrito está vacío')).toBeVisible();
  });
});
