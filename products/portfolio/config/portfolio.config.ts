import { createProductConfig, ProductConfigBase } from '@config/global.config';

/**
 * Portfolio product configuration.
 *
 * Switch target with TEST_ENV=local | qa | prod (or override URL via PORTFOLIO_URL).
 */

/** Extend ProductConfigBase with any Portfolio-specific config fields */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface PortfolioConfig extends ProductConfigBase {
  // Add product-specific fields here as Portfolio grows
}

const envBaseUrls: Record<string, string> = {
  local: 'http://localhost:3000/',
  qa: 'https://gulshan-sdet.in/',
  prod: 'https://gulshan-sdet.in/',
};

const envName = (process.env.TEST_ENV || 'qa').toLowerCase();
const defaultBaseUrl = envBaseUrls[envName];

if (!defaultBaseUrl) {
  throw new Error(
    `Unsupported TEST_ENV="${envName}" for Portfolio. Available: ${Object.keys(envBaseUrls).join(', ')}`,
  );
}

const portfolioConfig = createProductConfig<PortfolioConfig>(
  { envName },
  {
    productName: 'Portfolio',
    baseUrl: process.env.PORTFOLIO_URL || defaultBaseUrl,
  },
);

export default portfolioConfig;
