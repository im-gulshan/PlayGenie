import { When, Then } from '../support/steps';
import { portfolioData } from '../data';

When('I navigate to the Contact section', async function () {
  await this.pages.navigationPage.clickTab('Contact');
  await this.pages.contactPage.waitForSectionVisible();
});

Then('the Contact section should be visible', async function () {
  await this.pages.contactPage.waitForSectionVisible();
});

Then('the Contact section heading should be {string}', async function (expected: string) {
  await this.pages.contactPage.expectSectionHeadingContains(expected);
});

Then('the availability status badge should be visible', async function () {
  await this.pages.contactPage.expectStatusBadgeVisible();
});

Then('the email contact card should be visible', async function () {
  await this.pages.contactPage.expectEmailCardVisible();
});

Then('the email contact link should point to {string}', async function (expectedEmail: string) {
  await this.pages.contactPage.expectEmailHref(expectedEmail);
});

Then('the LinkedIn contact card should link to the correct profile', async function () {
  await this.pages.contactPage.expectLinkedInCardHref(portfolioData.contact.linkedInUrl);
});

Then('the GitHub contact card should link to the correct profile', async function () {
  await this.pages.contactPage.expectGitHubCardHref(portfolioData.contact.githubCardUrl);
});

Then('the footer LinkedIn link should be correct', async function () {
  await this.pages.contactPage.expectFooterLinkedInHref(portfolioData.contact.linkedInUrl);
});

Then('the footer GitHub link should be correct', async function () {
  await this.pages.contactPage.expectFooterGitHubHref(portfolioData.contact.githubUrl);
});

Then('the copyright text should contain {string}', async function (expectedText: string) {
  await this.pages.contactPage.expectCopyrightContains(expectedText);
});
