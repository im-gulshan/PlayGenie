import { expect } from '@playwright/test';
import { Given, Then } from '../support/steps';
import { portfolioData } from '../data';

Given('I am on the portfolio homepage', async function () {
  await this.pages.heroPage.waitForHeroVisible();
});

Then('the hero section should be visible', async function () {
  await this.pages.heroPage.expectHeroVisible();
});

Then('the name {string} should be displayed', async function (expectedName: string) {
  const nameText = await this.pages.heroPage.getNameText();
  expect(nameText.trim()).toBe(expectedName);
});

Then('the stats should show {string} years of experience', async function (expected: string) {
  const years = await this.pages.heroPage.getYearsExperience();
  expect(years.trim()).toContain(expected);
});

Then('the stats should show {string} domains', async function (expected: string) {
  const domains = await this.pages.heroPage.getDomains();
  expect(domains.trim()).toContain(expected);
});

Then('the stats should show {string} innovations', async function (expected: string) {
  const innovations = await this.pages.heroPage.getInnovations();
  expect(innovations.trim()).toContain(expected);
});

Then('the profile image should be visible', async function () {
  await this.pages.heroPage.expectProfileImageVisible();
});

Then('the email link should point to {string}', async function (expectedEmail: string) {
  const href = await this.pages.heroPage.getEmailHref();
  expect(href).toBe(`mailto:${expectedEmail}`);
});

Then('the LinkedIn link should be visible in the hero section', async function () {
  const href = await this.pages.heroPage.getLinkedInHref();
  expect(href).toBe(portfolioData.hero.linkedInUrl);
});

Then('the page title should be {string}', async function (expectedTitle: string) {
  const title = await this.pages.heroPage.getPageTitle();
  expect(title).toBe(expectedTitle);
});
