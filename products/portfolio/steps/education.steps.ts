import { expect } from '@playwright/test';
import { When, Then } from '../support/steps';
import { portfolioData } from '../data';

When('I navigate to the Education section', async function () {
  await this.pages.navigationPage.clickTab('Education');
  await this.pages.educationPage.waitForSectionVisible();
});

Then('the Education section should be visible', async function () {
  await this.pages.educationPage.waitForSectionVisible();
});

Then('the Education section heading should be {string}', async function (expected: string) {
  await this.pages.educationPage.expectSectionHeading(expected);
});

Then('the education section should display {int} cards', async function (expectedCount: number) {
  await this.pages.educationPage.expectCardCount(expectedCount);
});

Then('the first institution should be {string}', async function (expectedName: string) {
  await this.pages.educationPage.expectFirstInstitutionContains(expectedName);
});

Then('all expected institution names should be present', async function () {
  const count = await this.pages.educationPage.getCardCount();
  const names: string[] = [];
  for (let i = 0; i < count; i++) {
    names.push(await this.pages.educationPage.getInstitutionName(i));
  }
  const missing = portfolioData.education.institutions.filter((expected: string) => {
    const institution = expected.split(',')[0] ?? expected;
    return !names.some((n) => n.includes(institution));
  });
  expect(
    missing,
    `Missing institutions: ${JSON.stringify(missing)}. Actual institutions found: ${JSON.stringify(names)}`,
  ).toEqual([]);
});
