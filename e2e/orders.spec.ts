import { test, expect } from '@playwright/test';

const ORDERS = [
  {
    id: 10,
    customer_email: 'ana@example.com',
    total: 2500,
    status: 'pending',
    created_at: '2026-12-15 10:00:00',
  },
  {
    id: 11,
    customer_email: 'ana@example.com',
    total: 1000,
    status: 'paid',
    created_at: '2026-12-14 10:00:00',
  },
];

test.describe('/orders', () => {
  test('lists orders by email and cancels only pending ones', async ({ page }) => {
    await page.route(/\/api\/orders\?email=/, (route) =>
      route.fulfill({ json: { orders: ORDERS } })
    );
    await page.route('**/api/orders/10/cancel', (route) =>
      route.fulfill({ json: { status: 'ok', order: { ...ORDERS[0], status: 'cancelled' } } })
    );
    page.on('dialog', (dialog) => dialog.accept());

    await page.goto('/orders');
    await page.fill('#email-input', 'ana@example.com');
    await page.click('#search-button');

    const pendingRow = page.locator('tr[data-order-id="10"]');
    const paidRow = page.locator('tr[data-order-id="11"]');
    await expect(pendingRow).toContainText('pending');
    await expect(paidRow).toContainText('paid');
    await expect(pendingRow.locator('button[data-action="cancel"]')).toBeVisible();
    await expect(paidRow.locator('button[data-action="cancel"]')).toHaveCount(0);

    await pendingRow.locator('button[data-action="cancel"]').click();
    await expect(pendingRow).toContainText('cancelled');
    await expect(pendingRow.locator('button[data-action="cancel"]')).toHaveCount(0);
  });

  test('shows an empty state when the email has no orders', async ({ page }) => {
    await page.route(/\/api\/orders\?email=/, (route) => route.fulfill({ json: { orders: [] } }));

    await page.goto('/orders');
    await page.fill('#email-input', 'nadie@example.com');
    await page.click('#search-button');

    await expect(page.getByText('No hay órdenes para ese email')).toBeVisible();
  });
});
