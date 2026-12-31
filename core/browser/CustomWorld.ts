import { setWorldConstructor, World, IWorldOptions } from '@cucumber/cucumber';
import { Page, Browser, BrowserContext, APIRequestContext } from '@playwright/test';
import { Logger } from '@core/utils/logger';

/**
 * CustomWorld extends Cucumber's World with Playwright primitives.
 *
 * This class is 100% product-agnostic. Products attach their own
 * PageManager via product-level Before hooks (e.g., products/saucedemo/support/hooks.ts).
 *
 * The `pages` property is typed as `unknown` at the core level.
 * Products narrow `pages` and `sharedData` to strongly-typed interfaces via
 * `Omit<CustomWorld, 'sharedData'>` in `support/types.ts` paired with
 * `createTypedSteps<ProductWorld>()` in `support/steps.ts`.
 */
declare module '@cucumber/cucumber' {
  interface IWorld {
    logger: Logger;
    browser: Browser;
    context: BrowserContext;
    page: Page;
    request: APIRequestContext;
    pages: unknown;
    sharedData: Record<string, unknown>;
    scenarioId: string;
    scenarioStartMs: number;
    failedStepText?: string;
    init(scenarioName: string, scenarioId?: string): Promise<void>;
  }
}

export class CustomWorld extends World {
  logger: Logger;
  browser!: Browser;
  context!: BrowserContext;
  page!: Page;
  request!: APIRequestContext;
  pages!: unknown;
  sharedData: Record<string, unknown> = {};
  scenarioId = '';
  scenarioStartMs = 0;
  failedStepText?: string;

  constructor(options: IWorldOptions) {
    super(options);
    this.logger = new Logger('Scenario');
    this.sharedData = {};
  }

  async init(scenarioName: string, scenarioId?: string): Promise<void> {
    this.scenarioId = scenarioId ?? '';
    this.scenarioStartMs = Date.now();
    this.failedStepText = undefined;
    const shortId = this.scenarioId ? this.scenarioId.slice(0, 8) : '';
    const contextLabel = shortId || scenarioName;
    this.logger = new Logger(contextLabel);
  }
}

setWorldConstructor(CustomWorld);
