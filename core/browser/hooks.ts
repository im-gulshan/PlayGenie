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
const tracingStartedByWorld = new WeakMap<object, boolean>();
const diagnosticsByWorld = new WeakMap<object, string[]>();

const NO_AUTH_TAGS = new Set(['@login', '@no-auth']);
const RUN_META_PATH = path.resolve(config.artifactsDir, '../run-meta.json');

function resolveProductName(
  parameters: unknown,
  pickleUri: string,
  sharedProductName: unknown,
): string {
  const paramProduct =
    parameters && typeof parameters === 'object' && 'product' in parameters
      ? String((parameters as { product?: unknown }).product ?? '').trim()
      : '';
  if (paramProduct) return paramProduct.toLowerCase();

  const normalizedUri = pickleUri.replace(/\\/g, '/');
  const match = normalizedUri.match(/(?:^|\/)products\/([^/]+)\//);
  if (match?.[1]) return match[1].toLowerCase();

  return typeof sharedProductName === 'string' ? sharedProductName.trim().toLowerCase() : '';
}

BeforeAll(async function () {
  const env = process.env.TEST_ENV || 'qa';
  runLogger.info(
    `=== RUN START | env=${env} | browser=${config.browser} | headless=${config.headless} | trace=${config.trace} | screenshot=${config.screenshot} | logLevel=${getLogLevel()} ===`,
  );

  const browserType =
    config.browser === 'firefox' ? firefox : config.browser === 'webkit' ? webkit : chromium;
  globalBrowser = await browserType.launch({ headless: config.headless });

  if (!fs.existsSync(config.artifactsDir)) {
    fs.mkdirSync(config.artifactsDir, { recursive: true });
  }

  try {
    fs.writeFileSync(
      RUN_META_PATH,
      JSON.stringify({
        browserName: config.browser,
        browserVersion: globalBrowser.version(),
        env,
        startedAt: new Date().toISOString(),
      }),
      'utf8',
    );
  } catch (err) {
    runLogger.warn(`Could not write run metadata file: ${(err as Error).message}`);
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
  tracingStartedByWorld.set(this, false);

  const tagNames = scenario.pickle.tags.map((t) => t.name);
  const tagSuffix = tagNames.length > 0 ? ` [${tagNames.join(' ')}]` : '';
  this.logger.info(`START: ${scenario.pickle.name}${tagSuffix}`);

  // Strictly match product/env/persona storage state — NEVER fall back to another product's file.
  // Scenarios tagged @login or @no-auth intentionally start unauthenticated.
  const skipAuth = tagNames.some((tag) => NO_AUTH_TAGS.has(tag));
  let storageStatePath: string | undefined;

  if (!skipAuth && fs.existsSync(config.stateDir)) {
    const product = resolveProductName(
      this.parameters,
      scenario.pickle.uri,
      this.sharedData.productName,
    );
    const env = process.env.TEST_ENV || 'qa';
    const persona = (this.sharedData.persona as string) || 'default';

    if (product) {
      const exactPath = StorageManager.getStoragePath(product, env, persona);
      if (fs.existsSync(exactPath)) {
        // TTL check — warn if storage state is older than 1 hour
        const stats = fs.statSync(exactPath);
        const ageMs = Date.now() - stats.mtimeMs;
        const ONE_HOUR = 60 * 60 * 1000;
        if (ageMs > ONE_HOUR) {
          this.logger.warn(
            `Storage state ${path.basename(exactPath)} is ${Math.round(ageMs / 60000)} minutes old. Consider regenerating with npm run auth:${product}`,
          );
        }
        storageStatePath = exactPath;
      }
    }
  }

  // Create an isolated context for this scenario
  this.context = await globalBrowser!.newContext({
    recordVideo: config.recordVideo ? { dir: config.artifactsDir } : undefined,
    ...(storageStatePath ? { storageState: storageStatePath } : {}),
  });

  // Note: snapshots/screenshots in trace ZIPs capture fill() arguments (including passwords).
  // Restrict access to archived trace artifacts in CI if runs execute against sensitive creds.
  if (config.trace === 'on' || config.trace === 'retain-on-failure') {
    await this.context.tracing.start({ screenshots: true, snapshots: true });
    tracingStartedByWorld.set(this, true);
  }

  this.page = await this.context.newPage();
  this.page.setDefaultTimeout(config.actionTimeout);
  this.page.setDefaultNavigationTimeout(config.navigationTimeout);
  this.request = await request.newContext({ timeout: config.apiTimeout });

  // Collect browser console errors and uncaught page errors for failure diagnostics only.
  const diagnostics: string[] = [];
  this.page.on('console', (msg) => {
    if (msg.type() === 'error') {
      diagnostics.push(`[console.error] ${msg.text()}`);
    }
  });
  this.page.on('pageerror', (err) => {
    diagnostics.push(`[pageerror] ${err.message}`);
  });
  diagnosticsByWorld.set(this, diagnostics);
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
  const isFailureLike = status !== Status.PASSED && status !== Status.SKIPPED;
  const hasTracing = tracingStartedByWorld.get(this) === true;
  const video = this.page ? this.page.video() : null;
  const tracePath = path.join(config.artifactsDir, `trace-${scenario.pickle.id}-${Date.now()}.zip`);

  try {
    if (isFailureLike) {
      const currentUrl = this.page && !this.page.isClosed() ? this.page.url() : 'unavailable';
      this.attach(`Failure URL: ${currentUrl}`, 'text/plain');

      const diagnostics = diagnosticsByWorld.get(this) ?? [];
      if (diagnostics.length > 0) {
        this.attach(diagnostics.join('\n'), 'text/plain');
      }

      let tracePart = '';
      if (
        hasTracing &&
        this.context &&
        (config.trace === 'retain-on-failure' || config.trace === 'on')
      ) {
        try {
          await this.context.tracing.stop({ path: tracePath });
          tracingStartedByWorld.set(this, false);
          this.attach(`Trace saved to: ${tracePath}`, 'text/plain');
          tracePart = ` | Trace: ${tracePath}`;
        } catch (err) {
          this.logger.warn(`Failed to save trace: ${(err as Error).message}`);
        }
      }

      const rawError = scenario.result?.message ?? 'No error message provided';
      const cleanError = sanitizeErrorMessage(rawError);
      const locationPart = this.failedStepText
        ? ` | Step: "${this.failedStepText}"`
        : ' | Phase: Before hook';

      this.logger.error(
        `${status} (${durationSec}s): ${scenario.pickle.name}${locationPart} | URL: ${currentUrl}${tracePart}\n${cleanError}`,
      );

      if (config.screenshot !== 'off' && this.page && !this.page.isClosed()) {
        try {
          const screenshot = await this.page.screenshot({ fullPage: true });
          this.attach(screenshot, 'image/png');
        } catch (err) {
          this.logger.warn(`Failed to capture failure screenshot: ${(err as Error).message}`);
        }
      }
    } else {
      if (hasTracing && this.context) {
        try {
          if (config.trace === 'retain-on-failure') {
            await this.context.tracing.stop();
          } else if (config.trace === 'on') {
            await this.context.tracing.stop({ path: tracePath });
            this.attach(`Trace saved to: ${tracePath}`, 'text/plain');
          }
          tracingStartedByWorld.set(this, false);
        } catch (err) {
          this.logger.warn(`Failed to stop tracing cleanly: ${(err as Error).message}`);
        }
      }

      if (config.screenshot === 'on' && this.page && !this.page.isClosed()) {
        try {
          const screenshot = await this.page.screenshot({ fullPage: true });
          this.attach(screenshot, 'image/png');
        } catch (err) {
          this.logger.warn(`Failed to capture screenshot: ${(err as Error).message}`);
        }
      }

      this.logger.info(`${status} (${durationSec}s): ${scenario.pickle.name}`);
    }
  } finally {
    if (this.page && !this.page.isClosed()) {
      try {
        await this.page.close();
      } catch (err) {
        this.logger.warn(`Failed to close page: ${(err as Error).message}`);
      }
    }
    if (this.context) {
      try {
        await this.context.close();
      } catch (err) {
        this.logger.warn(`Failed to close context: ${(err as Error).message}`);
      }
    }
    if (video) {
      try {
        if (isFailureLike) {
          const videoPath = await video.path();
          this.attach(`Video saved to: ${videoPath}`, 'text/plain');
        } else {
          await video.delete();
        }
      } catch (err) {
        this.logger.warn(`Video handling warning: ${(err as Error).message}`);
      }
    }
    if (this.request) {
      try {
        await this.request.dispose();
      } catch (err) {
        this.logger.warn(`Failed to dispose API request context: ${(err as Error).message}`);
      }
    }
  }
});

AfterAll({ timeout: 15000 }, async function () {
  if (globalBrowser) {
    let closeTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      // Prevent Playwright's browser.close() from hanging indefinitely in parallel mode.
      await Promise.race([
        globalBrowser.close(),
        new Promise((_, reject) => {
          closeTimer = setTimeout(() => reject(new Error('Browser close timed out')), 5000);
          closeTimer.unref?.();
        }),
      ]);
    } catch (err) {
      runLogger.warn(`Browser shutdown warning: ${(err as Error).message}`);
    } finally {
      if (closeTimer) clearTimeout(closeTimer);
    }
  }

  runLogger.info('=== RUN END ===');
});
