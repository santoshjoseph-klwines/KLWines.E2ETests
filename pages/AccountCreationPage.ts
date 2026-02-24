import { Page, Locator, expect } from '@playwright/test';

export interface AccountCreationData {
  email: string;
  password: string;
  confirmPassword?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  acceptTerms?: boolean;
}

export class AccountCreationPage {
  readonly page: Page;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly confirmPasswordInput: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly phoneInput: Locator;
  readonly acceptTermsCheckbox: Locator;
  readonly createAccountButton: Locator;
  readonly errorMessages: Locator;

  constructor(page: Page) {
    this.page = page;
    this.emailInput = page.locator('input#Email, input[name="Email"], input[type="email"]').first();
    this.passwordInput = page.locator('input#Password, input[name="Password"], input[type="password"]:not([name*="Confirm"])').first();
    this.confirmPasswordInput = page.locator('input#ConfirmPassword, input[name="ConfirmPassword"], input[name*="confirm"][type="password"]').first();
    this.firstNameInput = page.locator('input#FirstName, input[name="FirstName"]').first();
    this.lastNameInput = page.locator('input#LastName, input[name="LastName"]').first();
    this.phoneInput = page.locator('input#Phone, input[name="Phone"], input[type="tel"]').first();
    this.acceptTermsCheckbox = page.getByLabel(/accept|agree|terms/i);
    this.createAccountButton = page.getByRole('button', { name: /continue|create account|sign up|register/i });
    this.errorMessages = page
      .locator('div.validation-summary-errors li, ul.validation-summary-errors li')
      .or(page.locator('[data-valmsg-summary="true"] li'))
      .or(page.locator('.field-validation-error'))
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

    const createAccountEntry = this.page.getByRole('button', { name: /create account|sign up|register/i }).first();
    await expect(createAccountEntry).toBeVisible({ timeout: 10000 });
    await createAccountEntry.click();
    await this.page.waitForLoadState('domcontentloaded');

    // K&L may show a mandatory state verification gate before registration.
    const isStateVerificationPage = /\/Shopper\/?$/.test(this.page.url())
      || await this.page.getByRole('heading', { name: /state verification/i }).first().isVisible({ timeout: 3000 }).catch(() => false);
    if (isStateVerificationPage) {
      const continueCandidates = [
        this.page.getByRole('link', { name: /continue/i }).first(),
        this.page.getByRole('button', { name: /continue/i }).first(),
        this.page.locator('a[href*="/Shopper/ShopperNew"], button:has-text("Continue"), button:has(img[alt="Continue"])').first(),
      ];

      for (const candidate of continueCandidates) {
        if (await candidate.isVisible({ timeout: 3000 }).catch(() => false)) {
          await candidate.click();
          await this.page.waitForLoadState('domcontentloaded');
          break;
        }
      }

      if (/\/Shopper\/?$/.test(this.page.url())) {
        await this.page.goto('/Shopper/ShopperNew');
        await this.page.waitForLoadState('domcontentloaded');
      }
    }

    await expect(this.emailInput).toBeVisible({ timeout: 15000 });
  }

  async createAccount(data: AccountCreationData) {
    await this.emailInput.fill(data.email);
    await this.passwordInput.fill(data.password);
    
    if (data.confirmPassword) {
      if (await this.confirmPasswordInput.isVisible({ timeout: 1000 })) {
        await this.confirmPasswordInput.fill(data.confirmPassword);
      }
    } else if (await this.confirmPasswordInput.isVisible({ timeout: 1000 })) {
      await this.confirmPasswordInput.fill(data.password);
    }

    if (data.firstName && await this.firstNameInput.isVisible({ timeout: 1000 })) {
      await this.firstNameInput.fill(data.firstName);
    }

    if (data.lastName && await this.lastNameInput.isVisible({ timeout: 1000 })) {
      await this.lastNameInput.fill(data.lastName);
    }

    if (data.phone && await this.phoneInput.isVisible({ timeout: 1000 })) {
      await this.phoneInput.fill(data.phone);
    }

    if (data.acceptTerms !== false && await this.acceptTermsCheckbox.isVisible({ timeout: 1000 })) {
      await this.acceptTermsCheckbox.check();
    }

    await this.createAccountButton.click();
  }

  async expectAccountCreated() {
    // Wait for navigation away from registration page
    await this.page.waitForLoadState('networkidle');
    await expect(this.page).not.toHaveURL(/register|signup|create-account/i);
  }

  async expectValidationErrors() {
    const meaningfulError = this.errorMessages.filter({ hasText: /\S+/ }).first();
    await expect(meaningfulError).toBeVisible({ timeout: 10000 });
  }

  async expectFieldError(fieldName: string) {
    const field = this.page.getByLabel(new RegExp(fieldName, 'i'));
    await expect(field).toHaveAttribute('aria-invalid', 'true');
  }
}
