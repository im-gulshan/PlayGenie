import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '@core/pages/BasePage';
import { Logger } from '@core/utils/logger';

export interface SelectedProduct {
  name: string;
  price: string;
}

export class ProductsPage extends BasePage {
  private readonly pageTitle: Locator;
  private readonly inventoryList: Locator;
  private readonly inventoryItems: Locator;
  private readonly cartLink: Locator;

  constructor(page: Page, logger?: Logger) {
    super(page, logger);

    // Locators strictly encapsulated within the Page Object
    this.pageTitle = page.locator('[data-test="title"]');
    this.inventoryList = page.locator('.inventory_list');
    this.inventoryItems = page.locator('.inventory_item');
    this.cartLink = page.locator('[data-test="shopping-cart-link"]');
  }

  async navigateToInventory(baseUrl: string): Promise<void> {
    const targetUrl = new URL('inventory.html', baseUrl).toString();
    await this.navigateTo(targetUrl);
  }

  async selectFirstProduct(): Promise<SelectedProduct> {
    const card = this.inventoryItems.first();
    const name = (await this.getText(card.locator('.inventory_item_name'))).trim();
    const price = (await this.getText(card.locator('.inventory_item_price'))).trim();
    await this.safeClick(card.getByRole('button', { name: 'Add to cart' }));
    return { name, price };
  }

  async openCart(): Promise<void> {
    await this.safeClick(this.cartLink);
  }

  async expectDashboardVisible(): Promise<void> {
    // Do NOT assert "Swag Labs" — that text also appears on the unauthenticated login page.
    await expect(this.page, 'URL should point to inventory page after login').toHaveURL(
      /\/inventory\.html/,
    );
    await expect(this.pageTitle, 'Products page title should be visible').toHaveText('Products');
    await expect(this.inventoryList, 'Inventory list should be visible').toBeVisible();
  }

  async selectMultipleProducts(n: number): Promise<SelectedProduct[]> {
    const selected: SelectedProduct[] = [];

    for (let i = 0; i < n; i++) {
      const card = this.inventoryItems.nth(i);
      const name = (await this.getText(card.locator('.inventory_item_name'))).trim();
      const price = (await this.getText(card.locator('.inventory_item_price'))).trim();
      await this.safeClick(card.getByRole('button', { name: 'Add to cart' }));
      selected.push({ name, price });
    }

    return selected;
  }
}
