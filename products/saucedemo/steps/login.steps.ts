import { expect } from '@playwright/test';
import config from '../config/saucedemo.config';
import { Given, When, Then } from '../support/steps';
import { sauceDemoData } from '../data';

Given('I navigate to the SauceDemo login page', async function () {
  this.logger.info(`Navigating to SauceDemo login page: ${config.baseUrl}`);
  await this.pages.loginPage.navigate(config.baseUrl);
});

When('I log in as {string}', async function (username: string) {
  const password = process.env.SAUCE_PASSWORD;

  if (!password) {
    this.logger.error('Missing SAUCE_PASSWORD in environment variables.');
    throw new Error(
      'Missing SAUCE_PASSWORD in environment variables. Please check your .env file.',
    );
  }

  this.logger.info(`Logging in as user: ${username}`);
  await this.pages.loginPage.login(username, password);
});

Then('the SauceDemo dashboard should be visible', async function () {
  await this.pages.productsPage.expectDashboardVisible();
});

Then('I should see a locked out error message', async function () {
  await this.pages.loginPage.waitForErrorMessage();
  const errorMessage = await this.pages.loginPage.getErrorMessage();
  expect(errorMessage).toBe(sauceDemoData.messages.lockedOutError);
});
