import { When, Then } from '../support/steps';
import { portfolioData } from '../data';

When('I navigate to the Experience section', async function () {
  // Experience is the default section — already visible after page load
  // but we click the tab to ensure it is active
  await this.pages.navigationPage.clickTab('Experience');
});

Then('the Experience section should be visible', async function () {
  await this.pages.experiencePage.expectSectionVisible();
});

Then('the Experience section heading should be {string}', async function (expected: string) {
  await this.pages.experiencePage.expectSectionHeading(expected);
});

Then(
  'the Experience section should show {int} company cards',
  async function (expectedCount: number) {
    await this.pages.experiencePage.expectCompanyCardCount(expectedCount);
  },
);

Then('the first company should be {string}', async function (expectedCompany: string) {
  await this.pages.experiencePage.expectCompanyNameAt(0, expectedCompany);
});

Then('the second company should be {string}', async function (expectedCompany: string) {
  await this.pages.experiencePage.expectCompanyNameAt(1, expectedCompany);
});

Then('the third company should be {string}', async function (expectedCompany: string) {
  await this.pages.experiencePage.expectCompanyNameAt(2, expectedCompany);
});

When('I click on the second experience card', async function () {
  await this.pages.experiencePage.toggleCard(1);
});

Then('the second experience card should be expanded', async function () {
  await this.pages.experiencePage.expectCardExpanded(1);
});

Then('all company names from the expected list should be present', async function () {
  await this.pages.experiencePage.expectCompanyCardCount(portfolioData.experience.companies.length);

  for (const [i, company] of portfolioData.experience.companies.entries()) {
    await this.pages.experiencePage.expectCompanyNameAt(i, company.name);
  }
});
