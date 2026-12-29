import { expect } from '@playwright/test';
import { When, Then } from '../support/steps';
import { sauceDemoData } from '../data';

When('User adds the first product to the cart', async function () {
  this.sharedData.firstProdName = await this.pages.productsPage.selectFirstProduct();
  this.logger.info(`Added product to cart: ${this.sharedData.firstProdName}`);
});

When('User proceeds to checkout', async function () {
  await this.pages.productsPage.openCart();
  await this.pages.cartPage.clickOnCheckout();
});

When('User add details in the checkout information page and click on Continue', async function () {
  const { firstName: fName, lastName: lName, zipCode: zCode } = sauceDemoData.checkout;
  await this.pages.checkoutInfoPage.addCheckoutInfo(fName, lName, zCode);
  this.logger.info(`Entered checkout details: ${fName} ${lName}, ${zCode}`);
  await this.pages.checkoutInfoPage.clickContinue();
});

Then('User should see the product name and price on the overview page', async function () {
  const expectedProductName = this.sharedData.firstProdName;
  const product: string[] = await this.pages.checkoutOverviewPage.getAllProductNames();
  this.logger.info(`Overview product: ${product[0]} (expected: ${expectedProductName})`);
  expect(product[0]).toBe(expectedProductName);
});

When('User completes the order', async function () {
  await this.pages.checkoutOverviewPage.clickFinish();
});

Then('User should see the order confirmation message', async function () {
  const expectedSuccessOrderMsg = sauceDemoData.messages.orderConfirmation;
  const actualSuccessOrderMsg: string =
    await this.pages.checkoutCompletePage.getConfirmationHeader();
  expect(actualSuccessOrderMsg).toBe(expectedSuccessOrderMsg);
});

When('User add {int} product in cart', async function (n: number) {
  this.sharedData.allProductsName = await this.pages.productsPage.selectMultipleProduct(n);
  this.logger.info(
    `Added ${this.sharedData.allProductsName.length} product(s) to cart: ${JSON.stringify(this.sharedData.allProductsName)}`,
  );
});

Then('User should see the multiple product name and price on the overview page', async function () {
  const expectedProductName = this.sharedData.allProductsName;
  const product: string[] = await this.pages.checkoutOverviewPage.getAllProductNames();
  this.logger.info(
    `Overview products: ${JSON.stringify(product)} (expected: ${JSON.stringify(expectedProductName)})`,
  );
  expect(product).toEqual(expectedProductName);
});
