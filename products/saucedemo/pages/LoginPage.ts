import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '@core/pages/BasePage';
import { Logger } from '@core/utils/logger';

export class LoginPage extends BasePage {
  private readonly usernameInput: Locator;
  private readonly passwordInput: Locator;
  private readonly loginButton: Locator;
  private readonly errorMessage: Locator;

  constructor(page: Page, logger?: Logger) {
    super(page, logger);

    // Locators strictly encapsulated within the Page Object
    this.usernameInput = page.locator('[data-test="username"]');
    this.passwordInput = page.locator('[data-test="password"]');
    this.loginButton = page.locator('[data-test="login-button"]');
    this.errorMessage = page.locator('[data-test="error"]');
  }

  async navigate(url: string): Promise<void> {
    await this.navigateTo(url);
  }

  async login(username: string, password: string): Promise<void> {
    await this.fillAndVerify(this.usernameInput, username);
    await this.fillSecret(this.passwordInput, password);
    await this.safeClick(this.loginButton);
  }

  async expectErrorMessage(expectedMessage: string): Promise<void> {
    await expect(this.errorMessage, 'Login error message should match expected text').toHaveText(
      expectedMessage,
    );
  }
}
