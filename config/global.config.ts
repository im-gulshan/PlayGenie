import 'dotenv/config';
import * as path from 'path';

export interface GlobalConfig {
  browser: string;
  headless: boolean;
  defaultTimeout: number;
  actionTimeout: number;
  navigationTimeout: number;
  apiTimeout: number;
  recordVideo: boolean;
  trace: 'on' | 'off' | 'retain-on-failure';
  screenshot: 'on' | 'off' | 'only-on-failure';
  artifactsDir: string;
  stateDir: string;
}

/** Environment-level config overrides (partial GlobalConfig + env metadata) */
export interface EnvironmentConfig extends Partial<GlobalConfig> {
  envName: string;
}

/** Base shape for all product configs — extends GlobalConfig with product-specific fields */
export interface ProductConfigBase extends GlobalConfig {
  productName: string;
  baseUrl: string;
  envName: string;
}

const VALID_BROWSERS = ['chromium', 'firefox', 'webkit'] as const;
const VALID_TRACE_MODES = ['on', 'off', 'retain-on-failure'] as const;
const VALID_SCREENSHOT_MODES = ['on', 'off', 'only-on-failure'] as const;

export function validateGlobalConfig(cfg: GlobalConfig): GlobalConfig {
  if (!VALID_BROWSERS.includes(cfg.browser as (typeof VALID_BROWSERS)[number])) {
    throw new Error(
      `Invalid BROWSER="${cfg.browser}". Allowed values: ${VALID_BROWSERS.join(', ')}`,
    );
  }
  if (!VALID_TRACE_MODES.includes(cfg.trace)) {
    throw new Error(
      `Invalid TRACE="${cfg.trace}". Allowed values: ${VALID_TRACE_MODES.join(', ')}`,
    );
  }
  if (!VALID_SCREENSHOT_MODES.includes(cfg.screenshot)) {
    throw new Error(
      `Invalid SCREENSHOT="${cfg.screenshot}". Allowed values: ${VALID_SCREENSHOT_MODES.join(', ')}`,
    );
  }
  for (const key of [
    'defaultTimeout',
    'actionTimeout',
    'navigationTimeout',
    'apiTimeout',
  ] as const) {
    if (!Number.isFinite(cfg[key]) || cfg[key] <= 0) {
      throw new Error(`Invalid timeout ${key}=${cfg[key]}. Must be a positive number.`);
    }
  }
  return cfg;
}

const config: GlobalConfig = validateGlobalConfig({
  // Browser settings (headed locally by default; headless in CI/Docker unless HEADLESS=false)
  browser: process.env.BROWSER || 'chromium',
  headless:
    process.env.HEADLESS !== undefined ? process.env.HEADLESS === 'true' : Boolean(process.env.CI),

  // Timeouts
  defaultTimeout: 30000,
  actionTimeout: 10000,
  navigationTimeout: 15000,
  apiTimeout: 10000,

  // Diagnostics
  recordVideo: process.env.RECORD_VIDEO === 'true',
  trace: (process.env.TRACE as GlobalConfig['trace']) || 'retain-on-failure',
  screenshot: (process.env.SCREENSHOT as GlobalConfig['screenshot']) || 'only-on-failure',

  // Paths
  artifactsDir: path.resolve(__dirname, '../reports/artifacts'),
  stateDir: path.resolve(__dirname, '../.state'),
});

/**
 * Create a fully typed product config by merging:
 *   global defaults ← environment overrides ← product overrides
 *
 * @param envConfig - Environment-specific overrides (loaded from config/env/)
 * @param productOverrides - Product-specific fields (name, baseUrl, etc.)
 * @returns A strongly-typed product configuration object
 *
 * @example
 * ```typescript
 * interface SauceDemoConfig extends ProductConfigBase {
 *   // Add product-specific fields here
 * }
 *
 * const config = createProductConfig<SauceDemoConfig>(envConfig, {
 *   productName: 'SauceDemo',
 *   baseUrl: 'https://www.saucedemo.com/',
 * });
 * ```
 */
export function createProductConfig<T extends ProductConfigBase>(
  envConfig: EnvironmentConfig,
  productOverrides: Omit<T, keyof GlobalConfig | 'envName'> & Partial<GlobalConfig>,
): T {
  return {
    ...config,
    ...envConfig,
    ...productOverrides,
    envName: envConfig.envName,
  } as T;
}

export default config;
