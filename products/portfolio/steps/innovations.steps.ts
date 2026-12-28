import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/steps';
import { portfolioData } from '../data';

When('I navigate to the Innovations section', async function () {
  this.logger.info('Navigating to Innovations section via tab');
  await this.pages.navigationPage.clickTab('Innovations');
  await this.pages.innovationsPage.waitForSectionVisible();
});

When('I toggle the first innovation item', async function () {
  this.logger.info('Toggling the first innovation item');
  await this.pages.innovationsPage.expandItem(0);
});

Then('the Innovations section should be visible', async function () {
  this.logger.info('Verifying Innovations section is visible');
  await this.pages.innovationsPage.waitForSectionVisible();
});

Then('the Innovations section heading should be {string}', async function (expected: string) {
  this.logger.info(`Verifying Innovations heading: ${expected}`);
  const heading = await this.pages.innovationsPage.getSectionHeading();
  expect(heading.trim()).toBe(expected);
});

Then('the innovations section should show at least {int} items', async function (minCount: number) {
  this.logger.info(`Verifying at least ${minCount} innovation items`);
  const count = await this.pages.innovationsPage.getItemCount();
  expect(count).toBeGreaterThanOrEqual(minCount);
});

Then('the first innovation item should be expanded', async function () {
  this.logger.info('Verifying first innovation item is expanded');
  await this.pages.innovationsPage.expectItemExpanded(0);
});

Then('the first innovation item should be collapsed', async function () {
  this.logger.info('Verifying first innovation item is collapsed');
  await this.pages.innovationsPage.expectItemCollapsed(0);
});

Then('the innovation titles should include {string}', async function (expectedTitle: string) {
  this.logger.info(`Verifying innovation title includes: ${expectedTitle}`);
  const count = await this.pages.innovationsPage.getItemCount();
  const titles: string[] = [];
  for (let i = 0; i < count; i++) {
    titles.push(await this.pages.innovationsPage.getItemTitle(i));
  }
  expect(
    titles.some((t) => t.includes(expectedTitle)),
    `Expected innovation title containing "${expectedTitle}". Actual titles found: ${JSON.stringify(titles)}`,
  ).toBe(true);
});

Then('all expected innovation titles should be present', async function () {
  this.logger.info('Verifying all expected innovation titles are present');
  const count = await this.pages.innovationsPage.getItemCount();
  const titles: string[] = [];
  for (let i = 0; i < count; i++) {
    titles.push(await this.pages.innovationsPage.getItemTitle(i));
  }
  const missing = portfolioData.innovations.items.filter(
    (expected: string) => !titles.some((t) => t.includes(expected)),
  );
  expect(
    missing,
    `Missing innovation titles: ${JSON.stringify(missing)}. Actual titles found: ${JSON.stringify(titles)}`,
  ).toEqual([]);
});
