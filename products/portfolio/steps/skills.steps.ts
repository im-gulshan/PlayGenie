import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/steps';
import { portfolioData } from '../data';

When('I navigate to the Skills section', async function () {
  this.logger.info('Navigating to Skills section via tab');
  await this.pages.navigationPage.clickTab('Skills');
  await this.pages.skillsPage.waitForSectionVisible();
});

When('I click the {string} skills category', async function (categoryName: string) {
  this.logger.info(`Clicking skills category: ${categoryName}`);
  await this.pages.skillsPage.clickCategory(categoryName);
  this.sharedData.activeSkillCategory = categoryName;
});

Then('the Skills section should be visible', async function () {
  this.logger.info('Verifying Skills section is visible');
  await this.pages.skillsPage.waitForSectionVisible();
});

Then('the Skills section heading should be {string}', async function (expected: string) {
  this.logger.info(`Verifying Skills heading: ${expected}`);
  const heading = await this.pages.skillsPage.getSectionHeading();
  expect(heading.trim()).toBe(expected);
});

Then('the skills category tabs should contain all expected categories', async function () {
  this.logger.info('Verifying all expected skill category tabs are present');
  const categories = await this.pages.skillsPage.getCategoryNames();
  const missing = portfolioData.skills.categories.filter(
    (expected: string) => !categories.some((actual) => actual.includes(expected)),
  );
  expect(
    missing,
    `Missing skill categories: ${JSON.stringify(missing)}. Actual categories found: ${JSON.stringify(categories)}`,
  ).toEqual([]);
});

Then('there should be {int} skill category tabs', async function (expectedCount: number) {
  this.logger.info(`Verifying ${expectedCount} skill category tabs`);
  const count = await this.pages.skillsPage.getCategoryCount();
  expect(count).toBe(expectedCount);
});

Then('the skill tags should be displayed', async function () {
  this.logger.info('Verifying skill tags are displayed');
  const count = await this.pages.skillsPage.getSkillTagCount();
  expect(count).toBeGreaterThan(0);
});

Then('the skill tags should include {string}', async function (expectedSkill: string) {
  this.logger.info(`Verifying skill tag includes: ${expectedSkill}`);
  await expect(
    this.pages.skillsPage.skillTags.filter({ hasText: expectedSkill }).first(),
  ).toBeVisible();
});
