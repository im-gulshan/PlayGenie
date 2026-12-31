# PlayGenie

**PlayGenie** is a UI Automation framework for multiple independent products, built on **Playwright** and **Cucumber.js (BDD)**.

## Core Architectural Principle: Strict Product Isolation
This framework is a monorepo containing multiple products. The golden rule of this architecture is **Strict Product Isolation**. 
Products **must never** share Page Objects, Components, or Locators. If Product A and Product B have an identical DatePicker, they must each own a copy of it. Generic framework utilities (browser lifecycle, reporting, base configuration) live in `core/`.

---

## 📁 Folder Structure
```text
/
├── core/                    # 100% Product-Agnostic logic
│   ├── api/                 # API helper utilities (ApiHelper)
│   ├── auth/                # Storage state management
│   ├── browser/             # CustomWorld, lifecycle hooks
│   ├── pages/               # BasePage abstract class
│   ├── reporting/           # Report generation
│   └── utils/               # Winston logger
├── config/                  # Global & Environment configurations
│   ├── env/                 # Per-environment config files (qa.ts, uat.ts, etc.)
│   └── global.config.ts     # Framework-wide settings
├── products/                # Isolated Product implementations
│   ├── portfolio/           # Portfolio UI test suite
│   │   ├── config/          # Environment URLs and overrides
│   │   ├── data/            # Env-aware test data
│   │   ├── features/        # BDD feature files
│   │   ├── pages/           # Page Objects (extend BasePage)
│   │   ├── steps/           # Step definitions
│   │   └── support/         # Product-level hooks
│   └── saucedemo/
│       ├── auth/            # Persona login state generation scripts
│       ├── config/          # Product-specific URLs and overrides
│       ├── data/            # Env-aware test data (common, qa, uat, index.ts)
│       ├── features/        # BDD feature files
│       ├── pages/           # Page Objects (extend BasePage)
│       ├── steps/           # Step definitions
│       └── support/         # Product-level hooks
├── Dockerfile               # Containerized execution
├── Jenkinsfile              # Declarative CI/CD pipeline
└── cucumber.js              # Profiles enforcing step definition isolation
```

---

## 🏗️ Architecture Highlights

### BasePage Pattern (Pure POM)
All page objects extend `BasePage` (from `core/pages/BasePage.ts`), which provides:
- Consistent constructor signature (`page: Page`, `logger: Logger`)
- Navigation utilities with proper wait states
- Click helpers with automatic scroll-into-view
- Input helpers with clear-fill-verify patterns
- Null-safe text extraction (single element and collections)
- Non-throwing visibility checks (returns `boolean`, never throws)
- Built-in Logger integration: automatic debug tracing for all interactions
- A contract that ensures consistency across all products. We use a **Pure Page Object Model** without abstract component layers to keep onboarding and development simple.

### PageManager
Each product has a `PageManager` that centralizes access to all page objects. Step definitions access pages via `this.pages.<pageName>`.

### Winston Logger
Industry-standard logging with 5 levels (`error`, `warn`, `info`, `http`, `debug`), timestamps, colorized console output, and file output (`logs/error.log`, `logs/combined.log`).

### Path Aliases
Clean imports using TypeScript path aliases:
- `@core/*` → `core/*`
- `@config/*` → `config/*`
- `@products/*` → `products/*`

---

## 🚀 How to Add a New Product (e.g., Product C)
Adding a new product does **not** require modifying `core`, or any other product. We provide a CLI script to instantly scaffold a new product's folder structure, generate template files, and inject the new profile into `cucumber.js` and `package.json`.

> **Prerequisite:** Make sure dependencies are installed (`npm install`).

```bash
# macOS / Linux / Git Bash
npm run generate:product -- --name productC

# Windows PowerShell (avoids PowerShell stripping the `--` separator)
npx tsx scripts/generate-product.ts --name productC
# or: npm run generate:product "--" --name productC
```

> **Note:** The generator lowercases the product name (e.g., `productC` → `productc`). It only scaffolds files—it does not run tests.

1. **Scaffold:** Run the command above.
2. **Author:** Add your pages to `products/productc/pages/` and step definitions to `products/productc/steps/`.
3. **Execute:** Run `npm run test:productc`.

---

## 🏗️ Authoring Tests

### 1. Creating a Feature
Create a `.feature` file in your product's `features/` directory. 
**Rule:** Write declarative, business-focused behavior. Do not use XPaths or CSS locators in the Gherkin text.

### 2. Adding a Page Object
Create a class in your product's `pages/` directory extending `BasePage`.
**Rule:** Keep all locators `private readonly` inside the Page Object and never expose them to Step Definitions. Expose action methods and web-first `expect*` assertion methods (e.g., `expectDashboardVisible()`, `expectErrorMessage(msg)`) so Playwright auto-retries assertions while keeping strict encapsulation.

### 3. Creating Step Definitions
Create a `.steps.ts` file in your product's `steps/` directory.
**Rule:** Step definitions must NEVER interact with DOM locators directly (e.g., no `expect(page.locator).toBeVisible()`). Call Page Object action and `expect*` methods instead.
**State:** You can share data between steps safely using the strongly-typed `this.sharedData` object which resets per scenario.

### 4. Test Data
Store test data fixtures in your product's `data/` directory using typed TypeScript objects. Each `data/index.ts` exports a strongly-typed static map keyed by `TEST_ENV` (failing fast if an unconfigured environment is requested).

### 5. Data-Driven Testing
When testing multiple input combinations (e.g., testing various user roles or validation messages), use Cucumber's `Scenario Outline` with an `Examples` table in your `.feature` file.
**Rule:** Keep the `.feature` file clean. Do not store sensitive data (like passwords) in the `Examples` table. Instead, pass non-sensitive keys (like `username` or `userRole`) through the step parameters, and resolve sensitive data via `.env` or centralized `data/` fixtures in the step definitions.

---

## 🔐 Authentication, Sessions, and Personas
To save time, the framework skips repetitive UI logins by leveraging Playwright's `storageState.json`.
1. **How it works:** A pre-test script in `products/product-x/auth/setup.ts` drives the browser to log in and saves the session cookie/token as a JSON file.
2. **Generate auth state:** Run `npm run auth:saucedemo` before test execution. The core `Before` hook automatically detects and injects available storage state files.
3. **Adding a Persona:** If you need a new persona (e.g., `manager`), add the credentials to your secure CI store, and call your product's `setup.ts` with the new persona name. It will generate `ProductX_Env_manager.json`.

---

## 💻 Execution Guide

### Local Configuration & Credentials
Configuration cascades from `global` -> `environment` -> `product`.

**Credentials (.env file):**
For local testing, you must create a `.env` file at the root of the project (copy `.env.example`). This file securely holds your credentials (e.g., `SAUCE_USERNAME`, `SAUCE_PASSWORD`) and is excluded from source control.

To change configurations on the fly, use Environment Variables:

* **Product:** `npm run test:saucedemo` or `npm run test:portfolio`
* **Environment:** `$env:TEST_ENV="uat"; npm run test:saucedemo` (PowerShell) or `TEST_ENV=uat npm run test:saucedemo` (Bash)
* **Browser:** `$env:BROWSER="firefox"; npm run test:portfolio`
* **Headless Mode:** `$env:HEADLESS="true"; npm run test:saucedemo` (By default, the framework runs in Headed mode locally).

### Test Filtering & Parallelism
* **Tags:** `npx cucumber-js -p saucedemo --tags "@smoke"`
* **Parallel:** `npm run test:saucedemo -- --parallel 4`

*(Because the `core` hooks generate a fresh incognito context for every scenario, parallel execution within a product is 100% safe).*

---

## 🐳 Docker Execution
Build and run tests in a containerized environment for consistent execution:

```bash
# Build the image
docker build -t playgenie .

# Run tests
docker run --rm playgenie

# Run with custom product/tags
docker run --rm playgenie npm run test:saucedemo -- --tags "@smoke"
```

---

## ⚙️ Jenkins CI/CD
The `Jenkinsfile` maps Jenkins parameters directly to the environment variables listed above. 
The pipeline includes:
1. **Lint** — enforces code quality before test execution
2. **Auth State Generation** — generates session state for faster test runs
3. **UI Test Execution** — runs tests with `catchError` for report continuity
4. **Report Generation** — generates the HTML dashboard

---

## 📊 Reporting & Troubleshooting
1. **HTML Report:** After execution, run `npm run report`. This auto-discovers all product JSON reports and generates a rich HTML dashboard in `reports/html-report/`.
2. **Screenshots:** If a scenario fails, a screenshot is automatically taken and attached directly to the report.
3. **Playwright Traces:** By default, a Trace ZIP is saved to `reports/artifacts/` on failure. You can view this trace by uploading it to [trace.playwright.dev](https://trace.playwright.dev) to time-travel through the DOM state of the failure.
4. **Logs:** Per-worker Winston logs are written to `logs/error-<pid>.log` (errors only) and `logs/combined-<pid>.log` (all levels) to avoid multi-process rotation races.

---

## 🤖 AI Development (Antigravity Skill)

This repository includes a **PlayGenie Framework Knowledge Skill** for the
[Antigravity IDE](https://antigravity.dev). It acts as the AI agent's single
source of truth about this codebase, preventing hallucination when debugging,
scaffolding, or extending the framework.

**Location:** `.agents/skills/playgenie-framework/`

**What it covers:**
- Full product inventory (every file in `portfolio` and `saucedemo`)
- Core layer: `BasePage`, `CustomWorld`, lifecycle hooks, `Logger`, `StorageManager`
- Config system and environment variable reference
- Established patterns for adding pages, features, steps, and new products
- All runnable commands, tags, Docker, and CI execution

The skill auto-activates when an AI agent works on anything in this repository.
No manual prompt is needed. Reference files are in `.agents/skills/playgenie-framework/references/`.

---

## 🛡️ Code Quality
- **ESLint 9 + Prettier** enforce code style, `no-console`, strict product isolation, and step-file import rules.
- **Husky + lint-staged** run lint and format checks on every `git commit`.
- **TypeScript ~5.7 strict mode** (`noImplicitOverride`, `noUncheckedIndexedAccess`) checks `core/`, `config/`, `products/`, and `scripts/` via `npm run typecheck`.
- **Zero-dependency unit tests** run via `npm run test:unit` (`node --import tsx --test`).
- **GitHub Actions CI** runs `typecheck`, `lint`, `format:check`, `test:unit`, and a Docker build smoke test on PRs and pushes to `main`.
