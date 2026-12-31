import { createTypedSteps } from '@core/browser/steps';
import { SauceDemoWorld } from './types';

export const { Given, When, Then } = createTypedSteps<SauceDemoWorld>();
