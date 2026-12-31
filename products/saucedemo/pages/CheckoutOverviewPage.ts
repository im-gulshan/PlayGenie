import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '@core/pages/BasePage';
import { Logger } from '@core/utils/logger';

export class CheckoutOverviewPage extends BasePage {
  private readonly finishButton: Locator;
  private readonly itemTotal: Locator;
  private readonly productNames: Locator;
  private readonly productPrices: Locator;

  constructor(page: Page, logger?: Logger) {
    super(page, logger);

    // Locators strictly encapsulated within the Page Object
    this.finishButton = page.getByRole('button', { name: 'finish' });
    this.itemTotal = page.locator('[data-test="subtotal-label"]');
    this.productNames = page.locator('.inventory_item_name');
    this.productPrices = page.locator('.inventory_item_price');
  }

  async clickFinish(): Promise<void> {
    await this.safeClick(this.finishButton);
  }

  async expectProductNames(expectedNames: string[]): Promise<void> {
    await expect(this.productNames, 'Overview product names should match cart').toHaveText(
      expectedNames,
    );
  }

  async expectProductPrices(expectedPrices: string[]): Promise<void> {
    await expect(this.productPrices, 'Overview product prices should match cart').toHaveText(
      expectedPrices,
    );
  }

  async expectSubtotalDisplayed(): Promise<void> {
    await expect(this.itemTotal, 'Overview item subtotal should be displayed').toContainText(
      'Item total: $',
    );
  }
}
