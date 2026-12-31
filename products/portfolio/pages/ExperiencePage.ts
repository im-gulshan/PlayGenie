import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '@core/pages/BasePage';
import { Logger } from '@core/utils/logger';

/**
 * ExperiencePage encapsulates the #experience section.
 *
 * The experience section shows a list of company cards in a timeline.
 * Each card is click-to-expand (accordion style).
 *
 * Key locator strategy:
 * - The section root: #experience
 * - Company name within a card: first element with font-bold/semibold text
 * - The first card (S&P Global) is expanded by default
 * - Clicking a collapsed card header toggles it open
 */
export class ExperiencePage extends BasePage {
  private readonly experienceSection: Locator;
  private readonly sectionHeading: Locator;
  private readonly companyCards: Locator;

  constructor(page: Page, logger?: Logger) {
    super(page, logger);

    this.experienceSection = page.locator('#experience');
    this.sectionHeading = this.experienceSection.locator('h2');
    // Each company card is a clickable div (cursor-pointer) inside the section
    this.companyCards = this.experienceSection.locator('[class*="cursor-pointer"]');
  }

  async expectSectionVisible(): Promise<void> {
    await expect(this.experienceSection, 'Experience section should be visible').toBeVisible();
  }

  async expectSectionHeading(expected: string): Promise<void> {
    await expect(this.sectionHeading, `Experience heading should be "${expected}"`).toHaveText(
      expected,
    );
  }

  async expectCompanyCardCount(expectedCount: number): Promise<void> {
    await expect(this.companyCards, `Should show ${expectedCount} company cards`).toHaveCount(
      expectedCount,
    );
  }

  async expectCompanyNameAt(index: number, expectedCompany: string): Promise<void> {
    const companyNameEl = this.companyCards.nth(index).locator('div').first();
    await expect(
      companyNameEl,
      `Company card ${index} should contain "${expectedCompany}"`,
    ).toContainText(expectedCompany);
  }

  /**
   * Click the nth card header to expand/collapse it.
   */
  async toggleCard(index: number): Promise<void> {
    this.logger.info(`Toggling experience card at index: ${index}`);
    await this.safeClick(this.companyCards.nth(index));
  }

  async expectCardExpanded(index: number): Promise<void> {
    const list = this.experienceSection.locator('ul').nth(index);
    await expect(list, `Experience card at index ${index} should be expanded`).toBeVisible();
  }

  async waitForSectionVisible(): Promise<void> {
    await this.waitForVisible(this.experienceSection);
  }
}
