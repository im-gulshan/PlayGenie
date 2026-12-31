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

    this.experienceSection = page.getByTestId('experience-section');
    this.sectionHeading = page.getByTestId('experience-heading');
    this.companyCards = this.experienceSection.getByTestId('experience-card');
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
    const companyNameEl = this.companyCards.nth(index).getByTestId('experience-company-name');
    await expect(
      companyNameEl,
      `Company card ${index} should contain "${expectedCompany}"`,
    ).toContainText(expectedCompany);
  }

  /**
   * Click the nth card header button to expand/collapse it.
   */
  async toggleCard(index: number): Promise<void> {
    this.logger.info(`Toggling experience card at index: ${index}`);
    await this.safeClick(this.companyCards.nth(index).getByTestId('experience-card-toggle'));
  }

  async expectCardExpanded(index: number): Promise<void> {
    const card = this.companyCards.nth(index);
    await expect(
      card.getByTestId('experience-card-toggle'),
      `Experience card ${index} toggle should have aria-expanded="true"`,
    ).toHaveAttribute('aria-expanded', 'true');
    await expect(
      card.getByTestId('experience-card-details'),
      `Experience card at index ${index} details should be visible`,
    ).toBeVisible();
  }

  async waitForSectionVisible(): Promise<void> {
    await this.waitForVisible(this.experienceSection);
  }
}
