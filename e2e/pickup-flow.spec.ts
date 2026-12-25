import { test, expect } from '@playwright/test';

const ORDER = {
  id: 100,
  customer_name: 'Ana',
  customer_email: 'ana@example.com',
  customer_phone: '0412-1234567',
  total: 2000,
  status: 'pending',
  payment_method: 'pago_movil',
  payment_reference: 'OP-100',
  order_type: 'pickup',
};

test.describe('pickup flow', () => {
  test('goes from cart checkout to delivered without curl', async ({ page }) => {
    const orders = [{ ...ORDER }];
    let checkoutPayload: Record<string, unknown> | undefined;

    page.on('dialog', (dialog) => dialog.accept());

    await page.addInitScript((cart) => {
      localStorage.setItem('cart', JSON.stringify(cart));
    }, [{ productId: 1, name: 'Pizza', price: 1000, quantity: 2 }]);

    await page.route('**/api/checkout', async (route) => {
      checkoutPayload = route.request().postDataJSON();
      await route.fulfill({ json: { order_id: ORDER.id, total: ORDER.total, status: 'pending' } });
    });
    await page.route(/\/api\/admin\/orders\?status=/, (route) => {
      const status = new URL(route.request().url()).searchParams.get('status');
      const filtered = orders.filter((order) => order.status === status);
      return route.fulfill({
        json: { orders: filtered, total: filtered.length, limit: 50, offset: 0 },
      });
    });
    await page.route(/\/api\/admin\/orders\/100\/status$/, (route) => {
      const body = route.request().postDataJSON() as { toStatus: string };
      const order = orders.find((candidate) => candidate.id === ORDER.id)!;
      order.status = body.toStatus;
      return route.fulfill({ json: { status: 'ok', order } });
    });

    await page.goto('/checkout');
    await page.fill('#customer-name', 'Ana');
    await page.fill('#customer-phone', '0412-1234567');
    await page.fill('#customer-email', 'ana@example.com');
    await page.selectOption('#payment-method', 'pago_movil');
    await page.fill('#payment-reference', 'OP-100');
    await page.click('#checkout-button');
    await expect(page.locator('#checkout-success')).toBeVisible();
    expect(checkoutPayload).toMatchObject({ payment_reference: 'OP-100' });

    await page.goto('/admin/orders');
    await page.fill('#admin-password', 'test-secret');
    await page.click('#admin-login');

    const row = page.locator('tr[data-order-id="100"]');
    await expect(row).toBeVisible();
    await row.locator('button[data-to-status="paid"]').click();
    await expect(row).toHaveCount(0);

    await page.click('button[data-status="paid"]');
    await expect(row).toBeVisible();
    await row.locator('button[data-to-status="in_kitchen"]').click();

    await page.click('button[data-status="in_kitchen"]');
    await expect(row).toBeVisible();
    await row.locator('button[data-to-status="ready"]').click();

    await page.click('button[data-status="ready"]');
    await expect(row).toBeVisible();
    await row.locator('button[data-to-status="delivered"]').click();

    await page.click('button[data-status="delivered"]');
    await expect(row).toContainText('Entregado');
    await expect(row.locator('button[data-to-status]')).toHaveCount(0);
  });
});
