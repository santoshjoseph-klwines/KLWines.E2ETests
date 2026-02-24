import { Page, Locator, expect } from '@playwright/test';
export class SearchPage {
  readonly page: Page;
  readonly resultCards: Locator;

  constructor(page: Page) {
    this.page = page;
    this.resultCards = page.locator('main a[href], #page-content a[href]');
  }

  async expectResults() {
    await expect(this.page.getByText(/your search/i).first()).toBeVisible({ timeout: 15000 });
  }

  async openFirstResult() {
    const href = await this.page.evaluate(() => {
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href]'));
      const match = links.find(link => {
        const url = link.getAttribute('href') || '';
        return /\/p\/i|\/products\/details|\/auction\/biddetail/i.test(url);
      });
      return match?.getAttribute('href') || null;
    });

    if (!href) {
      throw new Error('No search result links found.');
    }

    await this.page.goto(href);
  }

  async openFirstProductResult() {
    const href = await this.page.evaluate(() => {
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href]'));
      const match = links.find(link => {
        const url = link.getAttribute('href') || '';
        return /\/p\/i|\/products\/details/i.test(url);
      });
      return match?.getAttribute('href') || null;
    });

    if (!href) {
      throw new Error('No product result links found.');
    }

    await this.page.goto(href);
  }
}