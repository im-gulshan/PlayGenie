import 'dotenv/config';
import * as fs from 'fs';
import { chromium, Page, Browser, BrowserContext } from '@playwright/test';
import { StorageManager } from '@core/auth/storage-manager';
import { Logger } from '@core/utils/logger';
import saucedemoConfig from '../config/saucedemo.config';
import { LoginPage } from '../pages/LoginPage';
import { ProductsPage } from '../pages/ProductsPage';

interface AuthCredentials {
  username: string;
  password: string;
}

const DEFAULT_TTL_MS = 60 * 60 * 1000; // 1 hour
const logger = new Logger('SauceDemoAuth');

/**
 * Executes a one-time login via the UI to generate storageState JSON.
 * Reuses existing state if fresh unless `--force` is passed.
 *
 * Usage: npm run auth:saucedemo [-- --force]
 */
export async function setupAuthState(
  env: string,
  persona: string,
  credentials: AuthCredentials,
  options: { force?: boolean; ttlMs?: number } = {},
): Promise<void> {
  const statePath = StorageManager.getStoragePath('saucedemo', env, persona);
  const ttlMs = options.ttlMs ?? Number(process.env.AUTH_STATE_TTL_MS || DEFAULT_TTL_MS);

  if (!options.force && fs.existsSync(statePath)) {
    const ageMs = Date.now() - fs.statSync(statePath).mtimeMs;
    if (ageMs < ttlMs) {
      logger.info(
        `Fresh auth state already exists for ${persona} in ${env} (${Math.round(ageMs / 60000)}m old). Pass --force to regenerate.`,
      );
      return;
    }
    logger.warn(
      `Existing auth state is stale (${Math.round(ageMs / 60000)}m old). Regenerating...`,
    );
  }

  logger.info(`Generating auth state for ${persona} in ${env}...`);
  const browser: Browser = await chromium.launch({ headless: true });

  try {
    const context: BrowserContext = await browser.newContext();
    const page: Page = await context.newPage();

    const loginPage = new LoginPage(page, logger);
    const productsPage = new ProductsPage(page, logger);

    await loginPage.navigate(saucedemoConfig.baseUrl);
    await loginPage.login(credentials.username, credentials.password);
    await productsPage.expectDashboardVisible();

    StorageManager.ensureStateDir();
    await context.storageState({ path: statePath });
    logger.info(`Auth state saved to ${statePath}`);
    await context.close();
  } finally {
    await browser.close();
  }
}

// Self-executing when run directly via `npm run auth:saucedemo`
if (require.main === module) {
  const env = process.env.TEST_ENV || 'qa';
  const username = process.env.SAUCE_USERNAME || 'standard_user';
  const password = process.env.SAUCE_PASSWORD;
  const force = process.argv.includes('--force');

  if (!password) {
    logger.error('Missing SAUCE_PASSWORD. Check your .env file.');
    process.exit(1);
  }

  setupAuthState(env, 'default', { username, password }, { force })
    .then(() => logger.info('Auth setup complete.'))
    .catch((err: unknown) => {
      logger.error('Auth setup failed', err as Error);
      process.exit(1);
    });
}
