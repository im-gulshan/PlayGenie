import { Page, Locator, expect } from '@playwright/test';
import { Logger } from '@core/utils/logger';

/**
 * Abstract base class for all Page Objects.
 *
 * Provides a shared constructor contract and common utility methods
 * that eliminate boilerplate across product-level page objects.
 * Every product-level page object must extend this class.
 *
 * Methods follow Playwright's auto-waiting philosophy but add:
 * - Scroll-into-view before interactions
 * - Null-safe text extraction
 * - Navigation + wait composition
 * - Boolean visibility checks (non-throwing)
 *
 * @example
 * ```typescript
 * export class LoginPage extends BasePage {
 *   readonly usernameInput: Locator;
 *
 *   constructor(page: Page) {
 *     super(page);
 *     this.usernameInput = page.locator('[data-test="username"]');
 *   }
 *
 *   async login(user: string, pass: string): Promise<void> {
 *     await this.fillAndVerify(this.usernameInput, user);
 *     // ...
 *   }
 * }
 * ```
 */
export abstract class BasePage {
  protected logger: Logger;

  constructor(
    public readonly page: Page,
    logger?: Logger,
  ) {
    // Use provided logger or create a no-op fallback so pages work without one
    this.logger = logger ?? new Logger('BasePage');
  }

  // ─── Navigation ─────────────────────────────────────────────────────────────

  /** Navigate to a URL and wait for DOM content to be loaded. */
  async navigateTo(url: string): Promise<void> {
    const start = Date.now();
    try {
      await this.page.goto(url, { waitUntil: 'domcontentloaded' });
      this.logger.debug(`navigateTo (${Date.now() - start}ms) → ${url}`);
    } catch (err) {
      this.logger.debug(`navigateTo failed (${Date.now() - start}ms) → ${url}`);
      throw err;
    }
  }

  /** Wait until the DOM content is fully loaded. */
  async waitForPageLoad(): Promise<void> {
    await this.page.waitForLoadState('domcontentloaded');
  }

  /**
   * Wait until there are no pending network requests for 500ms.
   * @deprecated Avoid `networkidle` in Playwright tests — prefer web-first assertions on visible UI state.
   */
  async waitForNetworkIdle(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
  }

  /** Return the current page URL. */
  getPageUrl(): string {
    return this.page.url();
  }

  /** Return the current page title. */
  async getPageTitle(): Promise<string> {
    return this.page.title();
  }

  // ─── Click Helpers ──────────────────────────────────────────────────────────

  /**
   * Click an element with action timing logs.
   * Relies on Playwright's built-in auto-scrolling and actionability waits.
   */
  async safeClick(locator: Locator, options?: { timeout?: number }): Promise<void> {
    const desc = locator.toString();
    const start = Date.now();
    try {
      await locator.click(options);
      this.logger.debug(`safeClick (${Date.now() - start}ms) → ${desc}`);
    } catch (err) {
      this.logger.debug(`safeClick failed (${Date.now() - start}ms) → ${desc}`);
      throw err;
    }
  }

  /**
   * Click an element that triggers a full document navigation and wait for it cleanly.
   * Registers the load waiter before clicking to avoid resolving against the previous page.
   */
  async clickAndWait(
    locator: Locator,
    waitState: 'domcontentloaded' | 'networkidle' | 'load' = 'domcontentloaded',
  ): Promise<void> {
    const desc = locator.toString();
    const start = Date.now();
    try {
      if (waitState === 'networkidle') {
        await locator.click();
        await this.page.waitForLoadState('networkidle');
      } else if (waitState === 'load') {
        await Promise.all([this.page.waitForEvent('load'), locator.click()]);
      } else {
        await Promise.all([this.page.waitForEvent('domcontentloaded'), locator.click()]);
      }
      this.logger.debug(`clickAndWait (${Date.now() - start}ms) → ${desc}`);
    } catch (err) {
      this.logger.debug(`clickAndWait failed (${Date.now() - start}ms) → ${desc}`);
      throw err;
    }
  }

  // ─── Input Helpers ──────────────────────────────────────────────────────────

  /**
   * Fill an input field and verify its value with Playwright's auto-retrying assertion.
   * Note: `locator.fill()` already clears the existing value before typing.
   */
  async fillAndVerify(locator: Locator, value: string): Promise<void> {
    const desc = locator.toString();
    const start = Date.now();
    try {
      await locator.fill(value);
      await expect(locator).toHaveValue(value);
      this.logger.debug(`fillAndVerify (${Date.now() - start}ms) → ${desc}`);
    } catch (err) {
      this.logger.debug(`fillAndVerify failed (${Date.now() - start}ms) → ${desc}`);
      throw err;
    }
  }

  /**
   * Fill a sensitive input (e.g., password, token, API key) without asserting
   * its plaintext value back, preventing secret exposure in assertion diffs and logs.
   */
  async fillSecret(locator: Locator, value: string): Promise<void> {
    const desc = locator.toString();
    const start = Date.now();
    try {
      await locator.fill(value);
      this.logger.debug(`fillSecret (${Date.now() - start}ms) → ${desc}`);
    } catch (err) {
      this.logger.debug(`fillSecret failed (${Date.now() - start}ms) → ${desc}`);
      throw err;
    }
  }

  /** Select a dropdown option by its visible text. */
  async selectByText(locator: Locator, text: string): Promise<void> {
    await locator.selectOption({ label: text });
  }

  // ─── Text Extraction ───────────────────────────────────────────────────────

  /** Get text content of a single element, returning empty string if null. */
  async getText(locator: Locator): Promise<string> {
    const desc = locator.toString();
    const text = (await locator.textContent()) ?? '';
    this.logger.debug(`getText → ${desc} = "${text}"`);
    return text;
  }

  /** Get text content of all matching elements. */
  async getTexts(locator: Locator): Promise<string[]> {
    const desc = locator.toString();
    const texts = await locator.allTextContents();
    this.logger.debug(`getTexts → ${desc} = ${JSON.stringify(texts)}`);
    return texts;
  }

  // ─── Visibility Helpers ─────────────────────────────────────────────────────

  /**
   * Wait for an element to be visible.
   * @param timeout - Override the default timeout (ms).
   */
  async waitForVisible(locator: Locator, timeout?: number): Promise<void> {
    await expect(locator).toBeVisible({ timeout });
  }

  /** Wait for an element to disappear from the DOM or become hidden. */
  async waitForHidden(locator: Locator, timeout?: number): Promise<void> {
    await expect(locator).toBeHidden({ timeout });
  }

  /**
   * Non-throwing boolean check for element visibility.
   * Lets real errors (e.g., closed page, strict mode violation) surface instead of hiding them.
   */
  async isVisible(locator: Locator): Promise<boolean> {
    return locator.isVisible();
  }

  // ─── Scroll ─────────────────────────────────────────────────────────────────

  /** Scroll an element into the visible viewport. */
  async scrollToElement(locator: Locator): Promise<void> {
    await locator.scrollIntoViewIfNeeded();
  }
}
