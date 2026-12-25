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

async function fillCheckoutForm(page: Page): Promise<void> {
  await page.fill('#customer-name', 'Ana');
  await page.fill('#customer-phone', '0412-1234567');
  await page.fill('#customer-email', 'ana@example.com');
  await page.selectOption('#payment-method', 'pago_movil');
  await page.fill('#payment-reference', 'OP-123');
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

  test('submits the real checkout payload and shows confirmation without a dialog', async ({
    page,
  }) => {
    await seedCart(page, SEEDED_CART);
    let payload: Record<string, unknown> | undefined;
    let dialogs = 0;
    page.on('dialog', async (dialog) => {
      dialogs += 1;
      await dialog.dismiss();
    });
    await page.route('**/api/checkout', async (route) => {
      payload = route.request().postDataJSON();
      await route.fulfill({ json: { order_id: 42, total: 2500, status: 'pending' } });
    });

    await page.goto('/checkout');
    await fillCheckoutForm(page);
    await page.click('#checkout-button');

    await expect(page.locator('#checkout-success')).toBeVisible();
    await expect(page.locator('#checkout-order-id')).toHaveText('#42');
    await expect(page.locator('#checkout-success-total')).toContainText('25,00');
    await expect(page.locator('nav #cart-count')).toHaveText('0');
    expect(dialogs).toBe(0);
    expect(payload).toMatchObject({
      customer_name: 'Ana',
      customer_phone: '0412-1234567',
      customer_email: 'ana@example.com',
      payment_method: 'pago_movil',
      payment_reference: 'OP-123',
      items: [
        { product_id: 1, quantity: 2 },
        { product_id: 2, quantity: 1 },
      ],
    });
    expect(payload).not.toHaveProperty('order_type');
  });

  test('shows an inline error when the checkout fails', async ({ page }) => {
    await seedCart(page, SEEDED_CART);
    await page.route('**/api/checkout', (route) =>
      route.fulfill({
        status: 400,
        json: { status: 'error', message: 'Invalid checkout payload' },
      })
    );

    await page.goto('/checkout');
    await fillCheckoutForm(page);
    await page.click('#checkout-button');

    await expect(page.locator('#checkout-error')).toBeVisible();
    await expect(page.locator('#checkout-error')).toContainText('Invalid checkout payload');
    await expect(page.locator('#checkout-success')).toBeHidden();
  });
});
