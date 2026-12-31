import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '@core/pages/BasePage';
import { Logger } from '@core/utils/logger';

/**
 * InnovationsPage encapsulates the #innovations section.
 *
 * The innovations section shows items in an accordion (expand/collapse).
 * Each item has a title and a description revealed on expansion.
 */
export class InnovationsPage extends BasePage {
  private readonly innovationsSection: Locator;
  private readonly sectionHeading: Locator;
  private readonly accordionItems: Locator;
  private readonly accordionCards: Locator;

  constructor(page: Page, logger?: Logger) {
    super(page, logger);

    this.innovationsSection = page.locator('#innovations');
    this.sectionHeading = this.innovationsSection.locator('h2');
    // Scoped to #innovations so the selector cannot accidentally match other sections
    this.accordionItems = this.innovationsSection.locator(
      "xpath=.//span[contains(@class, 'text-sm sm:text-base leading-snug')]",
    );
    this.accordionCards = this.innovationsSection.locator('div.rounded-xl.border.overflow-hidden');
  }

  async expectSectionHeading(expected: string): Promise<void> {
    await expect(this.sectionHeading, `Innovations heading should be "${expected}"`).toHaveText(
      expected,
    );
  }

  async getItemCount(): Promise<number> {
    return this.accordionItems.count();
  }

  /**
   * Get the title of the nth innovation accordion item (0-indexed).
   */
  async getItemTitle(index: number): Promise<string> {
    const item = this.accordionItems.nth(index);
    return this.getText(item);
  }

  /**
   * Expand the nth accordion item.
   */
  async expandItem(index: number): Promise<void> {
    this.logger.info(`Toggling innovation item at index: ${index}`);
    await this.safeClick(this.accordionItems.nth(index));
  }

  private getExpandedContent(index: number): Locator {
    return this.accordionCards.nth(index).locator('xpath=./div[@class="overflow-hidden"]');
  }

  async expectItemExpanded(index: number): Promise<void> {
    const descEl = this.getExpandedContent(index);
    await expect(descEl, `Innovation item at index ${index} should be expanded`).toBeVisible();
  }

  async expectItemCollapsed(index: number): Promise<void> {
    const descEl = this.getExpandedContent(index);
    await expect(descEl, `Innovation item at index ${index} should be collapsed`).toBeHidden();
  }

  async waitForSectionVisible(): Promise<void> {
    await this.waitForVisible(this.innovationsSection);
  }
}
