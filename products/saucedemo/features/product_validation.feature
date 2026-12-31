@saucedemo @purchase
Feature: SauceDemo Place Order
    As a user of SauceDemo
    I want to Place The orders

    # Uses pre-generated storageState from `npm run auth:saucedemo` (no repetitive UI login)
    Background: Open authenticated inventory page
        Given User is on the SauceDemo inventory page

    @purchaseSingleProduct
    Scenario: Place a successful order
        When User adds the first product to the cart
        And User proceeds to checkout
        And User add details in the checkout information page and click on Continue
        Then User should see the product name and price on the overview page
        And User completes the order
        Then User should see the order confirmation message

    @purchaseMultipleProduct
    Scenario: Place order for multiple product
        When User add 2 product in cart
        And User proceeds to checkout
        And User add details in the checkout information page and click on Continue
        Then User should see the multiple product name and price on the overview page
        And User completes the order
        Then User should see the order confirmation message
