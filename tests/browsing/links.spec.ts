import { test, expect } from '@playwright/test';
import { HomePage } from '../../pages/HomePage';
import { checkLinksInSection, verifyNoBrokenLinks } from '../../utils/links';

test.describe('Link Validation @browsing', () => {
  test('should have no broken links on homepage', async ({ page }) => {
    const homePage = new HomePage(page);
    await homePage.goto();

    // Wait for page to be fully loaded
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => { });
    await page.waitForLoadState('domcontentloaded');

    // Mobile pages contain many links and slower request checks.
    const maxLinksToCheck = test.info().project.name === 'mobile-safari' ? 25 : 100;
    await verifyNoBrokenLinks(page, maxLinksToCheck);
  });

  test('should validate header navigation links', async ({ page }) => {
    const homePage = new HomePage(page);
    await homePage.goto();

    // Wait for page to be fully loaded
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => { });
    await page.waitForLoadState('domcontentloaded');

    const headerLinks = await checkLinksInSection(page, 'header, nav, [role="navigation"]');
    const brokenLinks = headerLinks.filter(link => link.status === 'broken' || (link.status === 'error' && !link.error?.includes('Cloudflare') && !link.error?.includes('Authentication')));

    if (brokenLinks.length > 0) {
      const brokenLinksInfo = brokenLinks.map(link =>
        `"${link.text}" (${link.url}) - ${link.status}${link.error ? `: ${link.error}` : ''}${link.statusCode ? ` (HTTP ${link.statusCode})` : ''}`
      ).join('\n');
      throw new Error(`Found ${brokenLinks.length} broken header links:\n${brokenLinksInfo}`);
    }

    expect(brokenLinks.length).toBe(0);
  });

  test('should validate footer links', async ({ page }) => {
    const homePage = new HomePage(page);
    await homePage.goto();

    // Wait for page to be fully loaded
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => { });
    await page.waitForLoadState('domcontentloaded');

    const footerLinks = await checkLinksInSection(page, 'footer');
    const brokenLinks = footerLinks.filter(link => link.status === 'broken' || (link.status === 'error' && !link.error?.includes('Cloudflare') && !link.error?.includes('Authentication')));

    if (brokenLinks.length > 0) {
      const brokenLinksInfo = brokenLinks.map(link =>
        `"${link.text}" (${link.url}) - ${link.status}${link.error ? `: ${link.error}` : ''}${link.statusCode ? ` (HTTP ${link.statusCode})` : ''}`
      ).join('\n');
      throw new Error(`Found ${brokenLinks.length} broken footer links:\n${brokenLinksInfo}`);
    }

    expect(brokenLinks.length).toBe(0);
  });

  test('should validate category links', async ({ page }) => {
    const homePage = new HomePage(page);
    await homePage.goto();

    // Wait for page to be fully loaded
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => { });
    await page.waitForLoadState('domcontentloaded');

    // Look for category/menu links
    const categoryLinks = await checkLinksInSection(page, '[data-testid="category"], .category, .menu-item');
    const brokenLinks = categoryLinks.filter(link => link.status === 'broken' || (link.status === 'error' && !link.error?.includes('Cloudflare') && !link.error?.includes('Authentication')));

    if (brokenLinks.length > 0) {
      const brokenLinksInfo = brokenLinks.map(link =>
        `"${link.text}" (${link.url}) - ${link.status}${link.error ? `: ${link.error}` : ''}${link.statusCode ? ` (HTTP ${link.statusCode})` : ''}`
      ).join('\n');
      throw new Error(`Found ${brokenLinks.length} broken category links:\n${brokenLinksInfo}`);
    }

    expect(brokenLinks.length).toBe(0);
  });

  test('should have working navigation links', async ({ page }) => {
    const homePage = new HomePage(page);
    await homePage.goto();

    // Validate a few main navigation links by HTTP response to avoid UI click flakiness.
    const navLinks = page.locator('nav a[href], header a[href]');
    const count = await navLinks.count();

    expect(count).toBeGreaterThan(0);

    let checked = 0;
    for (let i = 0; i < Math.min(3, count); i++) {
      const link = navLinks.nth(i);
      const href = await link.getAttribute('href');

      if (href && !href.startsWith('#') && !href.startsWith('mailto:') && !href.startsWith('tel:') && !href.startsWith('javascript:')) {
        const url = href.startsWith('http') ? href : new URL(href, page.url()).href;
        const response = await page.request.get(url, { timeout: 10000, maxRedirects: 5 });
        expect(response.status()).toBeLessThan(500);
        checked++;
      }
    }

    expect(checked).toBeGreaterThan(0);
  });
});

