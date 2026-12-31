import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '@core/pages/BasePage';
import { Logger } from '@core/utils/logger';

/**
 * HeroPage encapsulates the #about (hero) section.
 *
 * The hero section contains:
 * - Profile image
 * - Name (in a <strong> inside a <p>)
 * - Role text (SDET-II at S&P Global)
 * - Stats counters: Years Experience, Domains, Innovations
 * - Email and LinkedIn action links
 * - Scroll-down indicator
 */
export class HeroPage extends BasePage {
  private readonly heroSection: Locator;
  private readonly profileImage: Locator;
  private readonly nameBadge: Locator;
  private readonly yearsStatValue: Locator;
  private readonly domainsStatValue: Locator;
  private readonly innovationsStatValue: Locator;
  private readonly emailLink: Locator;
  private readonly linkedInLink: Locator;

  constructor(page: Page, logger?: Logger) {
    super(page, logger);

    this.heroSection = page.getByTestId('hero-section');
    this.profileImage = page.getByTestId('hero-profile-image');
    this.nameBadge = page.getByTestId('hero-name');
    this.yearsStatValue = page.getByTestId('stat-years-experience');
    this.domainsStatValue = page.getByTestId('stat-domains');
    this.innovationsStatValue = page.getByTestId('stat-innovations');
    this.emailLink = page.getByTestId('hero-email-link');
    this.linkedInLink = page.getByTestId('hero-linkedin-link');
  }

  async expectHeroVisible(): Promise<void> {
    await expect(this.heroSection, 'Hero section should be visible').toBeVisible();
  }

  async expectNameDisplayed(expectedName: string): Promise<void> {
    await expect(this.nameBadge, `Hero name should be "${expectedName}"`).toHaveText(expectedName);
  }

  async expectYearsExperience(expected: string): Promise<void> {
    await expect(this.yearsStatValue, `Years stat should contain "${expected}"`).toContainText(
      expected,
    );
  }

  async expectDomains(expected: string): Promise<void> {
    await expect(this.domainsStatValue, `Domains stat should contain "${expected}"`).toContainText(
      expected,
    );
  }

  async expectInnovations(expected: string): Promise<void> {
    await expect(
      this.innovationsStatValue,
      `Innovations stat should contain "${expected}"`,
    ).toContainText(expected);
  }

  async expectEmailHref(expectedEmail: string): Promise<void> {
    await expect(this.emailLink, 'Hero email link href should match').toHaveAttribute(
      'href',
      `mailto:${expectedEmail}`,
    );
  }

  async expectLinkedInVisibleAndMatches(expectedUrl: string): Promise<void> {
    await expect(this.linkedInLink, 'Hero LinkedIn link should be visible').toBeVisible();
    await expect(this.linkedInLink, 'Hero LinkedIn link href should match').toHaveAttribute(
      'href',
      expectedUrl,
    );
  }

  async expectPageTitle(expectedTitle: string): Promise<void> {
    await expect(this.page, `Page title should be "${expectedTitle}"`).toHaveTitle(expectedTitle);
  }

  async expectProfileImageVisible(): Promise<void> {
    await expect(this.profileImage, 'Profile image should be visible').toBeVisible();
  }

  async waitForHeroVisible(): Promise<void> {
    await this.waitForVisible(this.heroSection);
  }
}
