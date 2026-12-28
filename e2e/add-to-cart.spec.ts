import { test, expect } from '@playwright/test';

test.describe('add to cart', () => {
  test('shows an add-to-cart button on each product card in /shop', async ({ page }) => {
    await page.goto('/shop');
    await page.evaluate(() => localStorage.clear());
    const button = page.locator('[data-add-to-cart]').first();
    await expect(button).toBeVisible();
    await expect(button).toContainText('Añadir al carrito');
  });

  test('adds a product from /shop and updates the navbar count', async ({ page }) => {
    await page.goto('/shop');
    await page.evaluate(() => localStorage.clear());
    await expect(page.locator('nav #cart-count')).toHaveText('0');

    const first = page.locator('[data-add-to-cart]').first();
    await first.click();

    await expect(page.locator('nav #cart-count')).toHaveText('1');

    await first.click();
    await expect(page.locator('nav #cart-count')).toHaveText('2');
  });

  test('keeps the count after reloading the page', async ({ page }) => {
    await page.goto('/shop');
    await page.evaluate(() => localStorage.clear());
    await page.locator('[data-add-to-cart]').first().click();
    await expect(page.locator('nav #cart-count')).toHaveText('1');

    await page.reload();
    await expect(page.locator('nav #cart-count')).toHaveText('1');
  });

  test('adds a product from its detail page and updates the navbar count', async ({ page }) => {
    await page.goto('/shop');
    await page.evaluate(() => localStorage.clear());
    const first = page.locator('[data-add-to-cart]').first();
    const productId = await first.getAttribute('data-product-id');
    await page.goto(`/product?id=${productId}`);

    const addButton = page.locator('[data-add-to-cart]').first();
    await expect(addButton).toBeVisible();
    await addButton.click();

    await expect(page.locator('nav #cart-count')).toHaveText('1');
  });
});