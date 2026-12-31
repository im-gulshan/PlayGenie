import { Given, Then } from '../support/steps';
import { portfolioData } from '../data';

Given('I am on the portfolio homepage', async function () {
  await this.pages.heroPage.waitForHeroVisible();
});

Then('the hero section should be visible', async function () {
  await this.pages.heroPage.expectHeroVisible();
});

Then('the name {string} should be displayed', async function (expectedName: string) {
  await this.pages.heroPage.expectNameDisplayed(expectedName);
});

Then('the stats should show {string} years of experience', async function (expected: string) {
  await this.pages.heroPage.expectYearsExperience(expected);
});

Then('the stats should show {string} domains', async function (expected: string) {
  await this.pages.heroPage.expectDomains(expected);
});

Then('the stats should show {string} innovations', async function (expected: string) {
  await this.pages.heroPage.expectInnovations(expected);
});

Then('the profile image should be visible', async function () {
  await this.pages.heroPage.expectProfileImageVisible();
});

Then('the email link should point to {string}', async function (expectedEmail: string) {
  await this.pages.heroPage.expectEmailHref(expectedEmail);
});

Then('the LinkedIn link should be visible in the hero section', async function () {
  await this.pages.heroPage.expectLinkedInVisibleAndMatches(portfolioData.hero.linkedInUrl);
});

Then('the page title should be {string}', async function (expectedTitle: string) {
  await this.pages.heroPage.expectPageTitle(expectedTitle);
});
