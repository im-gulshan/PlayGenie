import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '@core/pages/BasePage';
import { Logger } from '@core/utils/logger';

/**
 * ContactPage encapsulates the #contact section and footer.
 *
 * The contact section contains:
 * - A status badge ("Available for Opportunities")
 * - Heading and location info
 * - Social/contact cards: Email, LinkedIn, GitHub, Telegram
 * - Footer links (LinkedIn, GitHub, Email) and copyright text
 */
export class ContactPage extends BasePage {
  private readonly contactSection: Locator;
  private readonly sectionHeading: Locator;
  private readonly statusBadge: Locator;
  private readonly emailCard: Locator;
  private readonly linkedInCard: Locator;
  private readonly githubCard: Locator;
  private readonly footerLinkedIn: Locator;
  private readonly footerGitHub: Locator;
  private readonly copyrightText: Locator;

  constructor(page: Page, logger?: Logger) {
    super(page, logger);

    this.contactSection = page.locator('#contact');
    this.sectionHeading = page.locator('#contact h2');
    this.statusBadge = page.locator('#contact').getByText('Available for Opportunities').first();
    // Social contact cards — identified by their link hrefs
    this.emailCard = page.locator('#contact a[href^="mailto"]').first();
    this.linkedInCard = page.locator('#contact a[href*="linkedin.com"]').first();
    this.githubCard = page.locator('#contact a[href*="github.com"]').first();
    // Footer
    this.footerLinkedIn = page.locator('footer').getByRole('link', { name: 'LinkedIn' });
    this.footerGitHub = page.locator('footer').getByRole('link', { name: 'GitHub' });
    this.copyrightText = page.locator('footer p');
  }

  async expectSectionHeadingContains(expected: string): Promise<void> {
    await expect(this.sectionHeading, `Contact heading should contain "${expected}"`).toContainText(
      expected,
    );
  }

  async expectStatusBadgeVisible(): Promise<void> {
    await expect(this.statusBadge, 'Availability status badge should be visible').toBeVisible();
  }

  async expectEmailCardVisible(): Promise<void> {
    await expect(this.emailCard, 'Email contact card should be visible').toBeVisible();
  }

  async expectEmailHref(expectedEmail: string): Promise<void> {
    await expect(this.emailCard, 'Email contact link href should match').toHaveAttribute(
      'href',
      `mailto:${expectedEmail}`,
    );
  }

  async expectLinkedInCardHref(expectedUrl: string): Promise<void> {
    await expect(this.linkedInCard, 'LinkedIn contact card href should match').toHaveAttribute(
      'href',
      expectedUrl,
    );
  }

  async expectGitHubCardHref(expectedUrl: string): Promise<void> {
    await expect(this.githubCard, 'GitHub contact card href should match').toHaveAttribute(
      'href',
      expectedUrl,
    );
  }

  async expectFooterLinkedInHref(expectedUrl: string): Promise<void> {
    await expect(this.footerLinkedIn, 'Footer LinkedIn link href should match').toHaveAttribute(
      'href',
      expectedUrl,
    );
  }

  async expectFooterGitHubHref(expectedUrl: string): Promise<void> {
    await expect(this.footerGitHub, 'Footer GitHub link href should match').toHaveAttribute(
      'href',
      expectedUrl,
    );
  }

  async expectCopyrightContains(expectedText: string): Promise<void> {
    await expect(this.copyrightText, `Copyright should contain "${expectedText}"`).toContainText(
      expectedText,
    );
  }

  async waitForSectionVisible(): Promise<void> {
    await this.waitForVisible(this.contactSection);
  }
}
