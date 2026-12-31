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
    this.sectionHeading = page.getByTestId('innovations-heading');
    this.accordionItems = this.innovationsSection.getByTestId('innovation-title');
    this.accordionCards = this.innovationsSection.getByTestId('innovation-card');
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
   * Toggle the nth accordion item via its accessible button.
   */
  async expandItem(index: number): Promise<void> {
    this.logger.info(`Toggling innovation item at index: ${index}`);
    await this.safeClick(this.accordionCards.nth(index).getByTestId('innovation-toggle'));
  }

  private getExpandedContent(index: number): Locator {
    return this.accordionCards.nth(index).getByTestId('innovation-content');
  }

  async expectItemExpanded(index: number): Promise<void> {
    await expect(
      this.accordionCards.nth(index).getByTestId('innovation-toggle'),
      `Innovation item ${index} toggle should have aria-expanded="true"`,
    ).toHaveAttribute('aria-expanded', 'true');
    await expect(
      this.getExpandedContent(index),
      `Innovation item at index ${index} should be expanded`,
    ).toBeVisible();
  }

  async expectItemCollapsed(index: number): Promise<void> {
    await expect(
      this.accordionCards.nth(index).getByTestId('innovation-toggle'),
      `Innovation item ${index} toggle should have aria-expanded="false"`,
    ).toHaveAttribute('aria-expanded', 'false');
    await expect(
      this.getExpandedContent(index),
      `Innovation item at index ${index} should be collapsed`,
    ).toBeHidden();
  }

  async waitForSectionVisible(): Promise<void> {
    await this.waitForVisible(this.innovationsSection);
  }
}
