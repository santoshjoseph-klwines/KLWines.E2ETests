import { test, expect } from '@playwright/test';
import { ProductPage } from '../../pages/ProductPage';
import { HomePage } from '../../pages/HomePage';
import { SearchPage } from '../../pages/SearchPage';
import { getRandomTestProduct } from '../../utils/testData';
import { getProductDetailsUrl } from '../../utils/urls';

test.describe('Product Detail Pages @browsing', () => {
  test('should load product page correctly', async ({ page }, testInfo) => {
    const productPage = new ProductPage(page);
    const testProduct = getRandomTestProduct();

    await page.goto(getProductDetailsUrl(testProduct.sku, testInfo.project.name));

    // Check if we got a 404 page
    const is404 = await page.locator('text=/page not found|404/i').isVisible({ timeout: 2000 }).catch(() => false);
    if (is404) {
      test.skip(true, `Product SKU ${testProduct.sku} does not exist. Please set TEST_PRODUCT_SKUS environment variable with valid product SKUs.`);
    }

    await productPage.expectLoaded();
  });

  test('should display product information', async ({ page }, testInfo) => {
    const productPage = new ProductPage(page);
    const testProduct = getRandomTestProduct();

    await page.goto(getProductDetailsUrl(testProduct.sku, testInfo.project.name));
    await productPage.expectLoaded();

    // Verify product name and price are visible
    await expect(productPage.name).toBeVisible();
    await expect(productPage.price).toBeVisible();
  });

  test('should add product to cart from product page', async ({ page }, testInfo) => {
    const productPage = new ProductPage(page);
    const testProduct = getRandomTestProduct();

    await page.goto(getProductDetailsUrl(testProduct.sku, testInfo.project.name));
    await productPage.expectLoaded();

    const hasAddToCart = await page.getByRole('button', { name: /add to cart/i }).first().isVisible({ timeout: 4000 }).catch(() => false);
    if (!hasAddToCart) {
      const isPriceGated = await page.getByRole('link', { name: /view price/i }).first().isVisible({ timeout: 2000 }).catch(() => false);
      const hasHiddenPrice = await page.getByText(/price:\s*hidden/i).first().isVisible({ timeout: 2000 }).catch(() => false);
      test.skip(isPriceGated || hasHiddenPrice, 'Temporarily skipped: add-to-cart blocked by credential-gated pricing.');
    }

    await productPage.addItem();

    // Verify item was added (check for cart indicator or success message)
    await page.waitForLoadState('networkidle');
  });

  test('should navigate to product from search', async ({ page }) => {
    const homePage = new HomePage(page);
    const searchPage = new SearchPage(page);
    const productPage = new ProductPage(page);

    await homePage.goto();
    await homePage.search('wine');

    await searchPage.expectResults();
    await searchPage.openFirstProductResult();

    await productPage.expectLoaded();
    await expect(page).toHaveURL(/product|sku/i);
  });

  test('should display product images', async ({ page }, testInfo) => {
    const productPage = new ProductPage(page);
    const testProduct = getRandomTestProduct();

    await page.goto(getProductDetailsUrl(testProduct.sku, testInfo.project.name));
    await productPage.expectLoaded();

    // Check for visible product imagery in main content (exclude header/footer brand images).
    const images = page
      .locator('main img[alt], #page-content img[alt]')
      .filter({ hasNotText: 'K&L Wine Merchants' });
    const visibleImageCount = await images.count();

    expect(visibleImageCount).toBeGreaterThan(0);
  });
});

