import { expect } from '@playwright/test';
import { When, Then } from '../support/steps';
import { portfolioData } from '../data';

When('I navigate to the Contact section', async function () {
  await this.pages.navigationPage.clickTab('Contact');
  await this.pages.contactPage.waitForSectionVisible();
});

When('I click the Telegram contact card', async function () {
  await this.pages.contactPage.clickTelegramCard();
});

When('I click the Back to Contact button', async function () {
  await this.pages.contactPage.clickBackToContact();
});

Then('the Contact section should be visible', async function () {
  await this.pages.contactPage.waitForSectionVisible();
});

Then('the Contact section heading should be {string}', async function (expected: string) {
  const heading = await this.pages.contactPage.getSectionHeading();
  expect(heading.trim()).toContain(expected);
});

Then('the availability status badge should be visible', async function () {
  await this.pages.contactPage.expectStatusBadgeVisible();
});

Then('the email contact card should be visible', async function () {
  await this.pages.contactPage.expectEmailCardVisible();
});

Then('the email contact link should point to {string}', async function (expectedEmail: string) {
  const href = await this.pages.contactPage.getEmailHref();
  expect(href).toBe(`mailto:${expectedEmail}`);
});

Then('the LinkedIn contact card should link to the correct profile', async function () {
  const href = await this.pages.contactPage.getLinkedInHref();
  expect(href).toContain('linkedin.com');
});

Then('the GitHub contact card should link to the correct profile', async function () {
  const href = await this.pages.contactPage.getGitHubHref();
  expect(href).toContain('github.com');
});

Then('the footer LinkedIn link should be correct', async function () {
  const href = await this.pages.contactPage.getFooterLinkedInHref();
  expect(href).toBe(portfolioData.contact.linkedInUrl);
});

Then('the footer GitHub link should be correct', async function () {
  const href = await this.pages.contactPage.getFooterGitHubHref();
  expect(href).toBe(portfolioData.contact.githubUrl);
});

Then('the copyright text should contain {string}', async function (expectedText: string) {
  const copyright = await this.pages.contactPage.getCopyrightText();
  expect(copyright).toContain(expectedText);
});
