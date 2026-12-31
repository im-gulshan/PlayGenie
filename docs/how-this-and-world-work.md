# How `this`, `CustomWorld`, `this.page`, and `this.pages` Work in PlayGenie

A simple, plain-English guide explaining how Playwright, Cucumber, and TypeScript work together in this framework — useful for quick revision and interviews.

---

## 1. The Big Picture (Simple Analogy)

Think of **`this`** as a **personal tray** Cucumber gives to every scenario when it starts.

- Before a scenario runs, our `Before` hooks put that scenario's own browser tab (`this.page`), logger (`this.logger`), and page objects (`this.pages`) onto that tray.
- Every step in that scenario reaches into **its own tray** using `this`.
- When the scenario ends, that tray is thrown away — so scenarios never leak data or tabs into each other.

```text
BeforeAll        ──► 1 globalBrowser per worker
Core Before #1   ──► Cucumber creates a fresh CustomWorld (this)
                     Sets this.logger with [pid:<pid>] [<id8>] (matches trace-<id>.zip)
                     Adds isolated BrowserContext + this.page (single tab) + logs START
Product Before #2──► this.pages = new PageManager(this.page, this.logger)
Step runs        ──► this.pages.contactPage.waitForSectionVisible()
ContactPage.ts   ──► this.waitForVisible(this.contactSection)
BasePage.ts      ──► await expect(locator).toBeVisible()
AfterStep/After  ──► Logs FAILED step (or Before hook), URL, trace path, clean error, or PASSED (duration)
```

---

## 2. `this.page` vs `this.pages` (Singular vs Plural)

They are **two completely different properties** declared on [`core/browser/CustomWorld.ts`](../core/browser/CustomWorld.ts):

```ts
page!: Page;       // singular: one Playwright browser tab
pages!: unknown;   // plural: the PageManager (holds all Page Objects)
```

| Property | Where it is set | What it holds |
| --- | --- | --- |
| **`this.page`** | [`core/browser/hooks.ts`](../core/browser/hooks.ts) | `await this.context.newPage()` — the single Playwright browser tab for this scenario |
| **`this.pages`** | [`products/portfolio/support/hooks.ts`](../products/portfolio/support/hooks.ts) | `new PageManager(this.page, this.logger)` — manager holding `contactPage`, `skillsPage`, `heroPage`, etc. |

`this.page` is **not** overwritten by `PageManager` — it is **passed into** `new PageManager(this.page, this.logger)` so every Page Object drives that exact browser tab.

> **Why hook order matters:** `cucumber.js` loads `core/browser/**/*.ts` **before** `products/*/support/**/*.ts`, so `this.page` is always created before `this.pages` uses it.

---

## 3. What `this.pages.contactPage.waitForSectionVisible()` Means

It's a simple 3-level chain:

```text
this (scenario's World object)
  └── .pages (PageManager instance)
        └── .contactPage (ContactPage instance)
              └── .waitForSectionVisible() (method on ContactPage)
```

1. **Declared:** `pages` on `CustomWorld` in [`core/browser/CustomWorld.ts`](../core/browser/CustomWorld.ts)
2. **Assigned:** `this.pages = new PageManager(this.page, this.logger)` in [`products/portfolio/support/hooks.ts`](../products/portfolio/support/hooks.ts)
3. **Typed:** `PortfolioWorld` in [`products/portfolio/support/types.ts`](../products/portfolio/support/types.ts) bound via `createTypedSteps<PortfolioWorld>()` in [`products/portfolio/support/steps.ts`](../products/portfolio/support/steps.ts) (gives TypeScript autocomplete for `this.pages.contactPage`)

---

## 4. Why You Can't Just Write `pages.contactPage` (Without `this.`)

In code, **"lives on an object"** simply means a variable or function is stored *inside* an object instead of floating freely on its own:

```ts
// Standalone variable (does NOT live on an object)
const count = 5;
console.log(count);       // Works

// Property inside an object ("lives on an object")
const world = {
  pages: { contactPage: '...' },
};
console.log(pages);       // Error: Cannot find name 'pages'
console.log(world.pages); // Works
```

Because `pages` lives **inside** the scenario's World object (`this`), you must write `this.pages`.

> **Why not make `pages` a global variable instead?**
> A global variable is shared and can leak state or hold a stale/closed browser tab across scenarios. Keeping `pages` on `this` guarantees every scenario gets a fresh, isolated copy.

---

## 5. Why `ContactPage.ts` Uses `this.waitForVisible(...)`

Inside [`products/portfolio/pages/ContactPage.ts`](../products/portfolio/pages/ContactPage.ts):

```ts
async waitForSectionVisible(): Promise<void> {
  await this.waitForVisible(this.contactSection);
}
```

- **Why `this.` is required (Java vs TypeScript/JS):**
  - In **Java**, `this.` is optional and mainly used to resolve shadowed names.
  - In **TypeScript/JavaScript**, there is **no implicit `this`**. Every call to an instance method or property — own *or* inherited — **must** use `this.` (or `super.`). Removing `this.` fails with `Cannot find name 'waitForVisible'`.
- **How it finds `BasePage.waitForVisible`:**
  - `ContactPage extends BasePage`.
  - JavaScript checks `ContactPage` first; since `waitForVisible` isn't defined there, it walks up to `BasePage` ([`core/pages/BasePage.ts`](../core/pages/BasePage.ts)) and runs it.
- **Why `this.` instead of `super.`:**
  - `this.waitForVisible(...)` respects **polymorphism** (if `ContactPage` or a subclass ever overrides `waitForVisible`, `this.` automatically calls the override).
  - `super.waitForVisible(...)` is only meant for calling the parent implementation from *inside* an override.

> Note: **`this` changes depending on where you are:**
> - Inside `contact.steps.ts` → `this` is the **scenario's World object** (`PortfolioWorld`).
> - Inside `ContactPage.ts` → `this` is the **`ContactPage` object** (which inherits from `BasePage`).

---

## 6. Why Steps Use `async function ()` Instead of `async () => {}`

Cucumber attaches `this` (the scenario's World object) to regular functions. Arrow functions (`=>`) do **not** have their own `this` binding, so `this.pages` would fail inside an arrow function.

```ts
// Correct
Then('the Contact section should be visible', async function () {
  await this.pages.contactPage.waitForSectionVisible();
});

// Wrong — loses Cucumber's `this`
Then('the Contact section should be visible', async () => {
  await this.pages.contactPage.waitForSectionVisible();
});
```

---

## 7. Quick Interview Cheat Sheet

**Q: Why do you use `this.pages.contactPage` in step definitions?**
> "We reuse one browser per worker, and each scenario gets its own isolated browser context and page. Before each scenario starts, our hooks save the page on `this.page` and pass it into `this.pages = new PageManager(this.page, this.logger)`. So in steps, `this.pages.contactPage` gives us that scenario's own page object without global variables or mixing data between tests."

**Common mistake to avoid:**
- Don't say *"each scenario opens its own browser."*
- Say *"we reuse one browser per worker, and each scenario gets its own isolated **`BrowserContext` and `page`**."*

**Q: How does `this` hold `pages`?**
> "Cucumber creates a fresh `CustomWorld` instance for each scenario and passes it as `this`. `CustomWorld` declares `pages`, our product `Before` hook assigns `this.pages = new PageManager(this.page, this.logger)`, and our step wrapper types `this` as `PortfolioWorld` for TypeScript autocomplete."

**Q: Why use `this.waitForVisible()` in `ContactPage` when the method is in `BasePage`?**
> "In TypeScript/JavaScript, `this.` is mandatory for calling any instance method — own or inherited. It looks on `ContactPage` first and falls back to `BasePage`, while keeping polymorphism intact if a subclass ever overrides it."
