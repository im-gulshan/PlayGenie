import {
  BeforeAll,
  AfterAll,
  Status,
  setDefaultTimeout,
  ITestCaseHookParameter,
  ITestStepHookParameter,
  Before,
  After,
  AfterStep,
} from '@cucumber/cucumber';
import { chromium, firefox, webkit, request, Browser } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import config from '@config/global.config';
import { Logger, getLogLevel } from '@core/utils/logger';
import { sanitizeErrorMessage } from '@core/utils/error-sanitizer';
import { StorageManager } from '@core/auth/storage-manager';

setDefaultTimeout(config.defaultTimeout);

let globalBrowser: Browser | undefined;
const runLogger = new Logger('Run');

BeforeAll(async function () {
  const env = process.env.TEST_ENV || 'qa';
  runLogger.info(
    `=== RUN START | env=${env} | browser=${config.browser} | headless=${config.headless} | trace=${config.trace} | logLevel=${getLogLevel()} ===`,
  );

  const browserType =
    config.browser === 'firefox' ? firefox : config.browser === 'webkit' ? webkit : chromium;
  globalBrowser = await browserType.launch({ headless: config.headless });

  if (!fs.existsSync(config.artifactsDir)) {
    fs.mkdirSync(config.artifactsDir, { recursive: true });
  }
});

/**
 * Core Before hook — sets up browser context, page, and API request context.
 *
 * This hook is registered in core/ which is loaded first via cucumber.js require order.
 * Product-level hooks (e.g., PageManager init) run after this because they are
 * loaded later in the require array. Cucumber executes Before hooks in registration order.
 */
Before(async function (scenario: ITestCaseHookParameter) {
  await this.init(scenario.pickle.name, scenario.pickle.id);

  const tags = scenario.pickle.tags.map((t) => t.name).join(' ');
  const tagSuffix = tags ? ` [${tags}]` : '';
  this.logger.info(`START: ${scenario.pickle.name}${tagSuffix}`);

  // Check for auth storage state to skip repetitive UI logins.
  // Looks for a product/persona-specific file, not just the first .json in .state/
  const stateDir = config.stateDir;
  let storageStatePath: string | undefined;

  if (fs.existsSync(stateDir)) {
    // Product hooks can set product name and persona via sharedData
    const product = (this.sharedData.productName as string) || '';
    const env = process.env.TEST_ENV || 'qa';
    const persona = (this.sharedData.persona as string) || 'default';

    // Look for an exact match first: {product}_{env}_{persona}.json
    const exactFile = `${product}_${env}_${persona}.json`;
    const exactPath = StorageManager.getStoragePath(product, env, persona);

    if (fs.existsSync(exactPath)) {
      // TTL check — warn if storage state is older than 1 hour
      const stats = fs.statSync(exactPath);
      const ageMs = Date.now() - stats.mtimeMs;
      const ONE_HOUR = 60 * 60 * 1000;
      if (ageMs > ONE_HOUR) {
        this.logger.warn(
          `Storage state ${exactFile} is ${Math.round(ageMs / 60000)} minutes old. Consider regenerating with npm run auth:*`,
        );
      }
      storageStatePath = exactPath;
    } else {
      // Fallback: use any available .json file (backward compatibility)
      const files = fs.readdirSync(stateDir).filter((f) => f.endsWith('.json'));
      if (files.length > 0) {
        storageStatePath = `${stateDir}/${files[0]}`;
        this.logger.debug(
          `No exact storage state match for ${exactFile}, falling back to ${files[0]}`,
        );
      }
    }
  }

  // Create an isolated context for this scenario
  this.context = await globalBrowser!.newContext({
    recordVideo: config.recordVideo ? { dir: config.artifactsDir } : undefined,
    ...(storageStatePath ? { storageState: storageStatePath } : {}),
  });

  if (config.trace === 'on' || config.trace === 'retain-on-failure') {
    await this.context.tracing.start({ screenshots: true, snapshots: true });
  }

  this.page = await this.context.newPage();
  this.page.setDefaultTimeout(config.actionTimeout);
  this.page.setDefaultNavigationTimeout(config.navigationTimeout);
  this.request = await request.newContext();
});

AfterStep(function (step: ITestStepHookParameter) {
  const duration = step.result?.duration;
  const durationMs = duration
    ? Math.round((duration.seconds ?? 0) * 1000 + (duration.nanos ?? 0) / 1e6)
    : 0;
  const stepText = step.pickleStep?.text ?? 'unknown step';
  const status = step.result?.status ?? Status.UNKNOWN;

  if (status === Status.FAILED) {
    this.failedStepText = stepText;
    this.logger.error(`STEP FAIL (${durationMs}ms): ${stepText}`);
  } else {
    this.logger.debug(`STEP ${status} (${durationMs}ms): ${stepText}`);
  }
});

After(async function (scenario: ITestCaseHookParameter) {
  const durationSec = this.scenarioStartMs
    ? ((Date.now() - this.scenarioStartMs) / 1000).toFixed(1)
    : '0.0';
  const status = scenario.result?.status ?? Status.UNKNOWN;

  if (status === Status.FAILED) {
    const currentUrl = this.page && !this.page.isClosed() ? this.page.url() : 'unavailable';
    this.attach(`Failure URL: ${currentUrl}`, 'text/plain');

    let tracePart = '';
    if (config.trace === 'retain-on-failure' || config.trace === 'on') {
      const tracePath = path.join(config.artifactsDir, `trace-${scenario.pickle.id}.zip`);
      await this.context.tracing.stop({ path: tracePath });
      this.attach(`Trace saved to: ${tracePath}`, 'text/plain');
      tracePart = ` | Trace: ${tracePath}`;
    }

    const rawError = scenario.result?.message ?? 'No error message provided';
    const cleanError = sanitizeErrorMessage(rawError);
    const locationPart = this.failedStepText
      ? ` | Step: "${this.failedStepText}"`
      : ' | Phase: Before hook';

    this.logger.error(
      `FAIL (${durationSec}s): ${scenario.pickle.name}${locationPart} | URL: ${currentUrl}${tracePart}\n${cleanError}`,
    );

    // Capture screenshot on failure
    if (this.page && !this.page.isClosed()) {
      const screenshot = await this.page.screenshot({ fullPage: true });
      this.attach(screenshot, 'image/png');
    }
  } else {
    // Stop tracing without saving if scenario passed and we only retain on failure
    if (config.trace === 'retain-on-failure') {
      await this.context.tracing.stop();
    } else if (config.trace === 'on') {
      const tracePath = path.join(config.artifactsDir, `trace-${scenario.pickle.id}.zip`);
      await this.context.tracing.stop({ path: tracePath });
      this.attach(`Trace saved to: ${tracePath}`, 'text/plain');
    }

    this.logger.info(`${status} (${durationSec}s): ${scenario.pickle.name}`);
  }

  await this.page.close();
  await this.context.close();
  await this.request.dispose();
});

AfterAll({ timeout: 15000 }, async function () {
  if (globalBrowser) {
    try {
      // Use Promise.race to prevent Playwright's browser.close() from hanging indefinitely.
      // This often happens in parallel mode when idle workers spin up and immediately shut down.
      await Promise.race([
        globalBrowser.close(),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Browser close timed out')), 5000),
        ),
      ]);
    } catch {
      // Browser may already be closed, unresponsive, or timed out — safe to ignore
    }
  }

  runLogger.info('=== RUN END ===');
});
