import { test, expect, type Page } from '@playwright/test';
import { ProductPage } from '../../pages/ProductPage';
import { CartPage } from '../../pages/CartPage';
import { getRandomTestProduct } from '../../utils/testData';
import { getProductDetailsUrl } from '../../utils/urls';

async function navigateToPurchasableProduct(page: Page, pdp: ProductPage, sku: string, projectName: string) {
  await page.goto(getProductDetailsUrl(sku, projectName));
  await pdp.expectLoaded();

  const hasAddToCart = await page.getByRole('button', { name: /add to cart/i }).first().isVisible({ timeout: 4000 }).catch(() => false);
  if (!hasAddToCart) {
    const isPriceGated = await page.getByRole('link', { name: /view price/i }).first().isVisible({ timeout: 2000 }).catch(() => false);
    const hasHiddenPrice = await page.getByText(/price:\s*hidden/i).first().isVisible({ timeout: 2000 }).catch(() => false);
    test.skip(isPriceGated || hasHiddenPrice, 'Temporarily skipped: cart flow blocked by credential-gated pricing.');
  }
}

test.describe('Cart Functionality @smoke', () => {
  test('should add to cart and start checkout', async ({ page }, testInfo) => {
    const testProduct = getRandomTestProduct();

    const pdp = new ProductPage(page);
    const cart = new CartPage(page);

    await navigateToPurchasableProduct(page, pdp, testProduct.sku, testInfo.project.name);
    await expect(pdp.name).toBeVisible();
    await expect(pdp.price).toBeVisible();

    await pdp.addItem();
    await page.waitForLoadState('networkidle');

    await cart.goto();
    await cart.expectHasItems();

    // Verify cart has at least one item
    const itemCount = await cart.lineItems.count();
    expect(itemCount).toBeGreaterThan(0);

    await cart.startCheckout();
    await page.waitForURL(/Checkout/i);
  });

  test('should display cart items correctly', async ({ page }, testInfo) => {
    const testProduct = getRandomTestProduct();

    const pdp = new ProductPage(page);
    const cart = new CartPage(page);

    await navigateToPurchasableProduct(page, pdp, testProduct.sku, testInfo.project.name);
    await pdp.addItem();
    await page.waitForLoadState('networkidle');

    await cart.goto();
    await cart.expectHasItems();

    // Verify checkout button is visible and enabled
    await expect(cart.checkoutBtn).toBeVisible();
  });
});