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
  await this.pages.projectsPage.expectSectionHeading(expected);
});

Then('the projects section should display at least one project card', async function () {
  const count = await this.pages.projectsPage.getProjectCardCount();
  expect(count).toBeGreaterThan(0);
});

Then('each project card should have a GitHub link', async function () {
  await this.pages.projectsPage.expectEachCardHasGitHubLink();
});

Then('the first project should have a GitHub link pointing to github.com', async function () {
  await this.pages.projectsPage.expectFirstGitHubLinkContains('github.com');
});
