import { test, expect } from '@playwright/test';

const ORDER = {
  id: 10,
  customer_name: 'Ana',
  customer_email: 'ana@example.com',
  customer_phone: '0412-1234567',
  total: 2000,
  status: 'pending',
  payment_method: 'pago_movil',
  payment_reference: 'OP-123',
  order_type: 'pickup',
};

const ITEMS = [
  { id: 1, order_id: 10, product_id: 1, quantity: 2, price: 1000, product_name: 'Pizza' },
];

const HISTORY = [
  {
    id: 1,
    order_id: 10,
    from_status: null,
    to_status: 'pending',
    note: null,
    actor: 'system',
    created_at: '2026-12-24 10:00:00',
  },
];

test.describe('/admin/orders', () => {
  test('lists pending orders, shows detail and marks the order as paid', async ({ page }) => {
    let orders = [ORDER];
    let patchBody: Record<string, unknown> | undefined;
    page.on('dialog', (dialog) => dialog.accept());

    await page.route(/\/api\/admin\/orders\?status=/, (route) => {
      const status = new URL(route.request().url()).searchParams.get('status');
      const filtered = status === 'pending' ? orders : [];
      return route.fulfill({ json: { orders: filtered, total: filtered.length, limit: 50, offset: 0 } });
    });
    await page.route(/\/api\/admin\/orders\/10\/history$/, (route) =>
      route.fulfill({ json: { history: HISTORY } })
    );
    await page.route(/\/api\/admin\/orders\/10$/, (route) =>
      route.fulfill({ json: { order: ORDER, items: ITEMS } })
    );
    await page.route(/\/api\/admin\/orders\/10\/status$/, (route) => {
      patchBody = route.request().postDataJSON();
      orders = [];
      return route.fulfill({ json: { status: 'ok', order: { ...ORDER, status: 'paid' } } });
    });

    await page.goto('/admin/orders');
    await page.fill('#admin-password', 'test-secret');
    await page.click('#admin-login');

    await expect(page.locator('[data-status="pending"][aria-selected="true"]')).toBeVisible();
    const row = page.locator('tr[data-order-id="10"]');
    await expect(row).toContainText('Ana');
    await expect(row).toContainText('ana@example.com');
    await expect(row).toContainText('20,00');

    await row.locator('button[data-action="view-detail"]').click();
    const detail = page.locator('#detail-modal-overlay');
    await expect(detail).toContainText('Detalle de orden #10');
    await expect(detail).toContainText('0412-1234567');
    await expect(detail).toContainText('Pago móvil');
    await expect(detail).toContainText('OP-123');
    await expect(detail).toContainText('Pizza');
    await page.click('#close-detail-modal');

    await row.locator('button[data-action="view-history"]').click();
    await expect(page.locator('#history-modal-overlay')).toContainText('Historial de orden #10');
    await page.click('#close-history-modal');

    await row.locator('button[data-action="update-status"][data-to-status="paid"]').click();
    await expect(page.getByText('No hay órdenes en esta fase')).toBeVisible();
    expect(patchBody).toMatchObject({ toStatus: 'paid', actor: 'operator' });
  });
});
