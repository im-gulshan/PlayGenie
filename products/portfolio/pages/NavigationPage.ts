import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '@core/pages/BasePage';
import { Logger } from '@core/utils/logger';

/**
 * NavigationPage handles the top header nav and bottom sticky tab navigation.
 *
 * The site uses two navigation systems:
 * 1. Header nav (visible on desktop): buttons inside the <header> element.
 * 2. Tab navigation (sticky bar below hero): buttons inside #sections-container.
 *
 * This page object exposes a unified navigate() for initial URL loading and
 * clickTab() to switch between sections via the sticky tab bar.
 */
export class NavigationPage extends BasePage {
  private readonly htmlRoot: Locator;
  private readonly headerNav: Locator;
  private readonly stickyTabBar: Locator;
  private readonly themeToggleButton: Locator;
  private readonly scrollToTopButton: Locator;
  private readonly brandHeading: Locator;

  constructor(page: Page, logger?: Logger) {
    super(page, logger);

    this.htmlRoot = page.locator('html');
    this.headerNav = page.locator('header nav');
    this.stickyTabBar = page.getByTestId('section-nav');
    this.themeToggleButton = page.getByRole('button', { name: 'Toggle theme' });
    this.scrollToTopButton = page.getByTestId('scroll-to-top');
    this.brandHeading = page.getByTestId('header-brand');
  }

  async navigate(url: string): Promise<void> {
    await this.navigateTo(url);
  }

  /**
   * Click a tab in the sticky navigation bar to switch the active section.
   * @param tabName - e.g. 'Skills', 'Projects', 'Experience'
   */
  async clickTab(tabName: string): Promise<void> {
    this.logger.info(`Clicking tab: ${tabName}`);
    const tab = this.stickyTabBar.getByRole('button', { name: tabName, exact: true });
    await this.safeClick(tab);
  }

  /**
   * Click a nav link in the header (desktop nav).
   * @param linkName - e.g. 'Experience', 'Skills'
   */
  async clickHeaderNavLink(linkName: string): Promise<void> {
    this.logger.info(`Clicking header nav link: ${linkName}`);
    const link = this.headerNav.getByRole('button', { name: linkName, exact: true });
    await this.safeClick(link);
  }

  async toggleTheme(): Promise<void> {
    this.logger.info('Toggling theme');
    await this.safeClick(this.themeToggleButton);
  }

  async clickScrollToTop(): Promise<void> {
    this.logger.info('Clicking scroll-to-top button');
    await this.safeClick(this.scrollToTopButton);
  }

  async expectStickyTabBarVisible(): Promise<void> {
    await expect(this.stickyTabBar, 'Sticky tab navigation should be visible').toBeVisible();
  }

  async waitForReady(timeout?: number): Promise<void> {
    await this.waitForVisible(this.stickyTabBar, timeout);
  }

  async expectScrollToTopVisible(): Promise<void> {
    await expect(this.scrollToTopButton, 'Scroll to top button should be visible').toBeVisible();
  }

  async expectThemeToggleVisible(): Promise<void> {
    await expect(this.themeToggleButton, 'Theme toggle button should be visible').toBeVisible();
  }

  async getBrandName(): Promise<string> {
    return this.getText(this.brandHeading);
  }

  async isDarkTheme(): Promise<boolean> {
    const className = (await this.htmlRoot.getAttribute('class')) ?? '';
    return className.split(/\s+/).includes('dark');
  }

  async expectThemeIsDark(expectedDark: boolean): Promise<void> {
    if (expectedDark) {
      await expect(this.htmlRoot, 'Expected dark theme class on <html>').toHaveClass(/\bdark\b/);
    } else {
      await expect(this.htmlRoot, 'Expected dark theme class removed from <html>').not.toHaveClass(
        /\bdark\b/,
      );
    }
  }

  async expectBrandName(expected: string): Promise<void> {
    await expect(this.brandHeading, `Header brand name should be "${expected}"`).toHaveText(
      expected,
    );
  }

  async getTabNames(): Promise<string[]> {
    const tabs = this.stickyTabBar.getByRole('button');
    return this.getTexts(tabs);
  }
}
