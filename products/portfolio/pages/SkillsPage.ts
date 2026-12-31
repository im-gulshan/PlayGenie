import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '@core/pages/BasePage';
import { Logger } from '@core/utils/logger';

/**
 * SkillsPage encapsulates the #skills section.
 *
 * Layout:
 * - The section has a heading "Skills" and a subtitle.
 * - On desktop: category filter buttons (Programming Languages, Automation Testing, etc.)
 *   are shown as pill-shaped buttons in a flex row (hidden md:flex).
 * - On mobile: a dropdown selector is used instead.
 * - The active category button has a different visual style (blue background + scale-105).
 * - Skill tags (technologies) are rendered as a list after selecting a category.
 */
export class SkillsPage extends BasePage {
  private readonly skillsSection: Locator;
  private readonly sectionHeading: Locator;
  private readonly desktopCategoryButtons: Locator;
  private readonly skillTagsContainer: Locator;
  private readonly skillTags: Locator;

  constructor(page: Page, logger?: Logger) {
    super(page, logger);

    this.skillsSection = page.locator('#skills');
    this.sectionHeading = this.skillsSection.locator('h2');
    // Desktop pill category buttons — the hidden md:flex container
    this.desktopCategoryButtons = this.skillsSection.locator('.hidden.md\\:flex button');
    // Skill tags container (rendered items after category is selected)
    this.skillTagsContainer = this.skillsSection.locator('div.flex-1');
    // Individual skill tags
    this.skillTags = this.skillTagsContainer.locator('span');
  }

  async expectSectionHeading(expected: string): Promise<void> {
    await expect(this.sectionHeading, `Skills heading should be "${expected}"`).toHaveText(
      expected,
    );
  }

  async expectCategoryCount(expectedCount: number): Promise<void> {
    await expect(
      this.desktopCategoryButtons,
      `Should have ${expectedCount} skill category tabs`,
    ).toHaveCount(expectedCount);
  }

  async expectSkillTagVisible(expectedSkill: string): Promise<void> {
    await expect(
      this.skillTags.filter({ hasText: expectedSkill }).first(),
      `Skill tag "${expectedSkill}" should be visible`,
    ).toBeVisible();
  }

  async getCategoryNames(): Promise<string[]> {
    return this.getTexts(this.desktopCategoryButtons);
  }

  /**
   * Click a skill category button by its name.
   * @param categoryName - e.g. 'Automation'
   */
  async clickCategory(categoryName: string): Promise<void> {
    this.logger.info(`Clicking skill category: ${categoryName}`);
    const btn = this.desktopCategoryButtons.filter({ hasText: categoryName }).first();
    await expect(btn, `Skill category "${categoryName}" should be visible`).toBeVisible();
    await this.safeClick(btn);
  }

  async getSkillTagCount(): Promise<number> {
    return this.skillTags.count();
  }

  async waitForSectionVisible(): Promise<void> {
    await this.waitForVisible(this.skillsSection);
  }
}
