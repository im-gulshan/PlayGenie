import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '@core/pages/BasePage';
import { Logger } from '@core/utils/logger';

export class CheckoutCompletePage extends BasePage {
  private readonly completeHeader: Locator;

  constructor(page: Page, logger?: Logger) {
    super(page, logger);

    // Locators strictly encapsulated within the Page Object
    this.completeHeader = page.locator('[data-test="complete-header"]');
  }

  async expectOrderConfirmation(expectedMessage: string): Promise<void> {
    await expect(
      this.completeHeader,
      'Order confirmation header should match expected text',
    ).toHaveText(expectedMessage);
  }
}
