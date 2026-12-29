import { expect } from '@playwright/test';
import { When, Then } from '../support/steps';

When('I navigate to the Projects section', async function () {
  await this.pages.navigationPage.clickTab('Projects');
  await this.pages.projectsPage.waitForSectionVisible();
});

Then('the Projects section should be visible', async function () {
  await this.pages.projectsPage.waitForSectionVisible();
});

Then('the Projects section heading should be {string}', async function (expected: string) {
  const heading = await this.pages.projectsPage.getSectionHeading();
  expect(heading.trim()).toBe(expected);
});

Then('the projects section should display at least one project card', async function () {
  const count = await this.pages.projectsPage.getProjectCardCount();
  expect(count).toBeGreaterThan(0);
});

Then('each project card should have a GitHub link', async function () {
  const cardCount = await this.pages.projectsPage.getProjectCardCount();
  const linkCount = await this.pages.projectsPage.getGitHubLinkCount();
  expect(linkCount).toBe(cardCount);
});

Then('the first project should have a GitHub link pointing to github.com', async function () {
  const href = await this.pages.projectsPage.getProjectGitHubHref(0);
  expect(href).toContain('github.com');
});
