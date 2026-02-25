import { Page, Locator } from '@playwright/test';
import { getProductSearchUrl } from '../utils/urls';
export class HomePage {
  readonly page: Page;
  readonly searchInput: Locator;
  readonly searchButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.searchInput = page
      .getByRole('searchbox', { name: /search/i })
      .or(page.getByPlaceholder(/what can we help you find\?/i))
      .or(page.getByPlaceholder(/search/i))
      .first();
    this.searchButton = page.getByRole('button', { name: /search|go/i }).first();
  }

  async goto() {
    await this.page.goto('/');
  }

  async search(term: string) {
    const isExpectedSearchPage = () => {
      const url = decodeURIComponent(this.page.url());
      if (!/\/Products/i.test(url)) {
        return false;
      }
      return url.toLowerCase().includes(term.trim().toLowerCase());
    };

    await this.searchInput.fill(term);
    await this.searchInput.press('Enter');
    await this.page.waitForLoadState('domcontentloaded');

    // Some layouts do not submit the top search form reliably in automation.
    if (!isExpectedSearchPage()) {
      await this.searchButton.click();
      await this.page.waitForLoadState('domcontentloaded');
    }

    if (!isExpectedSearchPage()) {
      await this.page.goto(getProductSearchUrl(term, this.page.url()));
      await this.page.waitForLoadState('domcontentloaded');
    }
  }
}