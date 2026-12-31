import { createTypedSteps } from '@core/browser/steps';
import { PortfolioWorld } from './types';

export const { Given, When, Then } = createTypedSteps<PortfolioWorld>();
