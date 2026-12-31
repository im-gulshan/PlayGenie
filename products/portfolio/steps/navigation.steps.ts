import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/steps';
import { portfolioData } from '../data';

Given('I note the current page theme', async function () {
  this.sharedData.initialIsDarkTheme = await this.pages.navigationPage.isDarkTheme();
});

When('I click the {string} tab in the section navigation', async function (tabName: string) {
  await this.pages.navigationPage.clickTab(tabName);
});

When('I click the {string} link in the header navigation', async function (linkName: string) {
  await this.pages.navigationPage.clickHeaderNavLink(linkName);
});

When('I click the theme toggle button', async function () {
  await this.pages.navigationPage.toggleTheme();
});

When('I click the scroll to top button', async function () {
  await this.pages.navigationPage.clickScrollToTop();
});

Then('the sticky tab navigation should be visible', async function () {
  await this.pages.navigationPage.expectStickyTabBarVisible();
});

Then('the theme toggle button should be visible', async function () {
  await this.pages.navigationPage.expectThemeToggleVisible();
});

Then('the page theme should change', async function () {
  await this.pages.navigationPage.expectThemeIsDark(!this.sharedData.initialIsDarkTheme);
});

Then('the page theme should return to the initial theme', async function () {
  await this.pages.navigationPage.expectThemeIsDark(Boolean(this.sharedData.initialIsDarkTheme));
});

Then('the scroll to top button should be visible', async function () {
  await this.pages.navigationPage.expectScrollToTopVisible();
});

Then('the tab navigation should contain all expected tabs', async function () {
  const tabNames = await this.pages.navigationPage.getTabNames();
  for (const expectedTab of portfolioData.navigation.tabs) {
    expect(tabNames).toContain(expectedTab);
  }
});

Then('the brand name {string} should appear in the header', async function (expected: string) {
  await this.pages.navigationPage.expectBrandName(expected);
});
