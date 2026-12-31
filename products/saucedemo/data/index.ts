import qaData from './qa.data';
import uatData from './uat.data';

export type SauceDemoData = typeof qaData;

const envDataMap: Record<string, SauceDemoData> = {
  qa: qaData,
  uat: uatData,
};

const envName = (process.env.TEST_ENV || 'qa').toLowerCase();
const selectedData = envDataMap[envName];

if (!selectedData) {
  throw new Error(
    `No saucedemo test data configured for TEST_ENV="${envName}". Available: ${Object.keys(envDataMap).join(', ')}`,
  );
}

export const sauceDemoData: SauceDemoData = selectedData;
