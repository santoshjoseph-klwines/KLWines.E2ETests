import { Page, Locator, expect } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly rememberMeCheckbox: Locator;
  readonly forgotPasswordLink: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.emailInput = page.locator('input#Email, input[name="Email"], input[type="email"]').first();
    this.passwordInput = page.locator('input#Password, input[name="Password"], input[type="password"]:not([name*="Confirm"])').first();
    this.loginButton = page.getByRole('button', { name: /log in|sign in|login/i });
    this.rememberMeCheckbox = page.getByLabel(/remember me/i);
    this.forgotPasswordLink = page
      .getByRole('link', { name: /reset your password|forgot password/i })
      .or(page.getByRole('button', { name: /reset your password|forgot password/i }))
      .first();
    this.errorMessage = page
      .locator('div.validation-summary-errors li, ul.validation-summary-errors li')
      .or(page.locator('[data-valmsg-summary="true"] li'))
      .or(page.locator('[role="alert"]'))
      .or(page.locator('.error'))
      .or(page.locator('.error-message'));
  }

  async goto() {
    await this.page.goto('/');
    await this.page.waitForLoadState('domcontentloaded');
    const loginLink = this.page.getByRole('link', { name: /login/i }).first();
    await expect(loginLink).toBeVisible({ timeout: 15000 });
    await loginLink.click();
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.emailInput).toBeVisible({ timeout: 15000 });
  }

  async login(email: string, password: string, rememberMe = false) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    if (rememberMe && await this.rememberMeCheckbox.isVisible({ timeout: 1000 }).catch(() => false)) {
      await this.rememberMeCheckbox.check();
    }
    await this.loginButton.click();
  }

  async expectLoginSuccess() {
    await expect(this.page).not.toHaveURL(/login|account\/login/i);
    await this.page.waitForLoadState('networkidle');
  }

  async expectLoginError(message?: string) {
    if (message) {
      await expect(this.errorMessage).toContainText(message);
    } else {
      await expect(this.errorMessage).toBeVisible();
    }
  }

  async clickForgotPassword() {
    await this.forgotPasswordLink.click();
  }
}
