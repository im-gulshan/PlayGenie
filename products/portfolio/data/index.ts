import qaData from './qa.data';

export type PortfolioData = typeof qaData;

const envDataMap: Record<string, PortfolioData> = {
  local: qaData,
  qa: qaData,
  prod: qaData,
};

const envName = (process.env.TEST_ENV || 'qa').toLowerCase();
const selectedData = envDataMap[envName];

if (!selectedData) {
  throw new Error(
    `No portfolio test data configured for TEST_ENV="${envName}". Available: ${Object.keys(envDataMap).join(', ')}`,
  );
}

export const portfolioData: PortfolioData = selectedData;
