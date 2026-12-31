import config from '../config/saucedemo.config';
import { Given, When, Then } from '../support/steps';
import { sauceDemoData } from '../data';

Given('User is on the SauceDemo inventory page', async function () {
  await this.pages.productsPage.navigateToInventory(config.baseUrl);
  await this.pages.productsPage.expectDashboardVisible();
});

When('User adds the first product to the cart', async function () {
  const product = await this.pages.productsPage.selectFirstProduct();
  this.sharedData.firstProdName = product.name;
  this.sharedData.firstProdPrice = product.price;
  this.logger.info(`Added product to cart: ${product.name} (${product.price})`);
});

When('User proceeds to checkout', async function () {
  await this.pages.productsPage.openCart();
  await this.pages.cartPage.clickOnCheckout();
});

When('User add details in the checkout information page and click on Continue', async function () {
  const { firstName: fName, lastName: lName, zipCode: zCode } = sauceDemoData.checkout;
  await this.pages.checkoutInfoPage.addCheckoutInfo(fName, lName, zCode);
  this.logger.info('Entered checkout information details');
  await this.pages.checkoutInfoPage.clickContinue();
});

Then('User should see the product name and price on the overview page', async function () {
  await this.pages.checkoutOverviewPage.expectProductNames([this.sharedData.firstProdName!]);
  await this.pages.checkoutOverviewPage.expectProductPrices([this.sharedData.firstProdPrice!]);
  await this.pages.checkoutOverviewPage.expectSubtotalDisplayed();
});

When('User completes the order', async function () {
  await this.pages.checkoutOverviewPage.clickFinish();
});

Then('User should see the order confirmation message', async function () {
  await this.pages.checkoutCompletePage.expectOrderConfirmation(
    sauceDemoData.messages.orderConfirmation,
  );
});

When('User add {int} product in cart', async function (n: number) {
  const products = await this.pages.productsPage.selectMultipleProducts(n);
  this.sharedData.allProductsName = products.map((p) => p.name);
  this.sharedData.allProductsPrice = products.map((p) => p.price);
  this.logger.info(`Added ${products.length} product(s) to cart: ${JSON.stringify(products)}`);
});

Then('User should see the multiple product name and price on the overview page', async function () {
  await this.pages.checkoutOverviewPage.expectProductNames(this.sharedData.allProductsName!);
  await this.pages.checkoutOverviewPage.expectProductPrices(this.sharedData.allProductsPrice!);
  await this.pages.checkoutOverviewPage.expectSubtotalDisplayed();
});
