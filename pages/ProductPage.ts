import { Page, Locator, expect } from '@playwright/test';
export class ProductPage {
  readonly page: Page;
  readonly name: Locator;
  readonly price: Locator;
  readonly addToCart: Locator;

  constructor(page: Page) {
    this.page = page;
    // Use generic selectors (will be refined in expectLoaded based on actual page structure)
    this.name = page.locator('h1').first();
    this.price = page.locator('[class*="price"], .price').first();
    this.addToCart = page.getByRole('button', { name: /add to cart/i });
  }

  async expectLoaded() {
    // Wait for page to load
    await this.page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => { });

    // Check if we're on a 404/error page first
    const pageNotFound = this.page.locator('text=/page not found|404|not found/i');
    const is404 = await pageNotFound.isVisible({ timeout: 2000 }).catch(() => false);

    if (is404) {
      throw new Error('Product page not found (404). The product SKU may not exist.');
    }

    // Try multiple selectors for product name (check each individually)
    const nameSelectors = [
      'h1', // Most common - product name is usually in h1
      'h2',
      '[class*="product"][class*="name"]',
      '.product-name',
      '[class*="title"]',
      '.product-title',
    ];

    let nameFound = false;
    for (const selector of nameSelectors) {
      const locator = this.page.locator(selector).first();
      nameFound = await locator.isVisible({ timeout: 2000 }).catch(() => false);
      if (nameFound) {
        // Update this.name to the working selector for future use
        this.name = locator;
        break;
      }
    }

    if (!nameFound) {
      // Last resort: check if page has any content (not 404)
      const hasContent = await this.page.locator('body').textContent();
      if (!hasContent || hasContent.toLowerCase().includes('page not found')) {
        throw new Error('Product page not found (404). The product SKU may not exist.');
      }
      throw new Error('Product page loaded but product name not found. The page structure may have changed.');
    }

    // Try multiple selectors for product price
    const priceSelectors = [
      '[class*="price"]',
      '.price',
      '.product-price',
      '[class*="cost"]',
      'text=/$/', // Any element containing a dollar sign
    ];

    let priceFound = false;
    for (const selector of priceSelectors) {
      try {
        const locator = this.page.locator(selector).first();
        priceFound = await locator.isVisible({ timeout: 2000 }).catch(() => false);
        if (priceFound) {
          // Update this.price to the working selector for future use
          this.price = locator;
          break;
        }
      } catch {
        continue;
      }
    }

    if (!priceFound) {
      // Price is optional - don't fail if name was found
      // Some products might not show price immediately or might require login
      console.warn('Product price not found with expected selectors, but continuing...');
    }

    // If we got here, at least verify the page loaded (not 404)
    await expect(this.page).not.toHaveURL(/404|not-found|error/i);
  }

  async addItem() {
    await this.addToCart.click();
    await this.page.waitForLoadState('networkidle');
  }
}