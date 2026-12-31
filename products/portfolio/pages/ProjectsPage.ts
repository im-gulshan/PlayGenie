import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '@core/pages/BasePage';
import { Logger } from '@core/utils/logger';

/**
 * ProjectsPage encapsulates the #projects section.
 *
 * Each project card shows:
 * - Project name / title
 * - Description
 * - Technology tags
 * - GitHub link
 */
export class ProjectsPage extends BasePage {
  private readonly projectsSection: Locator;
  private readonly sectionHeading: Locator;
  private readonly projectCards: Locator;
  private readonly githubLinks: Locator;

  constructor(page: Page, logger?: Logger) {
    super(page, logger);

    this.projectsSection = page.locator('#projects');
    this.sectionHeading = this.projectsSection.locator('h2');
    // Full card wrapper containing both the accordion header and expanded GitHub link
    // (Previously `[class*="group"]` only matched the header sibling, not the card.)
    this.projectCards = this.projectsSection.locator('div.rounded-xl.border.overflow-hidden');
    // GitHub links within the section
    this.githubLinks = this.projectsSection.locator('a[href*="github.com"]');
  }

  async expectSectionHeading(expected: string): Promise<void> {
    await expect(this.sectionHeading, `Projects heading should be "${expected}"`).toHaveText(
      expected,
    );
  }

  async getProjectCardCount(): Promise<number> {
    return this.projectCards.count();
  }

  async expectEachCardHasGitHubLink(): Promise<void> {
    const cardCount = await this.projectCards.count();
    expect(cardCount, 'Expected at least one project card').toBeGreaterThan(0);
    for (let i = 0; i < cardCount; i++) {
      await expect(
        this.projectCards.nth(i).locator('a[href*="github.com"]').first(),
        `Project card ${i} should contain a GitHub link`,
      ).toBeVisible();
    }
  }

  async expectFirstGitHubLinkContains(expectedSubstring: string): Promise<void> {
    await expect(
      this.githubLinks.first(),
      `First project GitHub link should contain "${expectedSubstring}"`,
    ).toHaveAttribute('href', new RegExp(expectedSubstring.replace(/\./g, '\\.')));
  }

  async waitForSectionVisible(): Promise<void> {
    await this.waitForVisible(this.projectsSection);
  }
}
