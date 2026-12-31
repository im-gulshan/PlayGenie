import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '@core/pages/BasePage';
import { Logger } from '@core/utils/logger';

/**
 * EducationPage encapsulates the #education section.
 *
 * The education section shows academic history cards with:
 * - Institution name
 * - Degree / qualification
 * - Year range
 */
export class EducationPage extends BasePage {
  private readonly educationSection: Locator;
  private readonly sectionHeading: Locator;
  private readonly educationCards: Locator;

  constructor(page: Page, logger?: Logger) {
    super(page, logger);

    this.educationSection = page.locator('#education');
    this.sectionHeading = this.educationSection.locator('h2');
    // Scoped to #education so the selector cannot accidentally match other sections
    this.educationCards = this.educationSection.locator(
      "xpath=.//div[contains(@class, 'flex items-start justify-between')]//span[contains(@class, '700')]",
    );
  }

  async expectSectionHeading(expected: string): Promise<void> {
    await expect(this.sectionHeading, `Education heading should be "${expected}"`).toHaveText(
      expected,
    );
  }

  async expectCardCount(expectedCount: number): Promise<void> {
    await expect(
      this.educationCards,
      `Should display ${expectedCount} education cards`,
    ).toHaveCount(expectedCount);
  }

  async expectFirstInstitutionContains(expectedName: string): Promise<void> {
    await expect(
      this.educationCards.first(),
      `First institution should contain "${expectedName}"`,
    ).toContainText(expectedName);
  }

  async getCardCount(): Promise<number> {
    return this.educationCards.count();
  }

  /**
   * Get the institution name from the nth education card (0-indexed).
   */
  async getInstitutionName(index: number): Promise<string> {
    return this.getText(this.educationCards.nth(index));
  }

  async waitForSectionVisible(): Promise<void> {
    await this.waitForVisible(this.educationSection);
  }
}
