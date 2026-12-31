# Execution Guide

This framework relies on environment variables and Cucumber CLI arguments to dynamically construct the test execution context.

## 0. Local Credentials (.env)
Before running tests locally, ensure you have created a `.env` file at the root of the repository. You can copy the structure from `.env.example`.
This file is used to securely inject sensitive data without exposing them in the Git repository. `SAUCE_PASSWORD` is required (see `.env.example`), and `SAUCE_USERNAME` is optional (defaults to `standard_user` in `products/saucedemo/auth/setup.ts`). Do not commit your `.env` file!


## Base Execution (Product Selection)
Execution is strictly isolated by product via `cucumber.js` profiles.
```bash
# Execute SauceDemo
npm run test:saucedemo

# Execute Portfolio
npm run test:portfolio
```

*(These map to `cucumber-js -p <profile>` internally in `package.json`.)*

---

## 1. Auth State Generation (Optional)
Generate auth storage state to skip repetitive UI logins and reduce execution time:
```bash
npm run auth:saucedemo
```
This creates a `{Product}_{Env}_{Persona}.json` file in `.state/` that is automatically injected into the browser context for each scenario.

---

## 2. Environment Selection
Change the target environment by setting `TEST_ENV`. This dynamically loads the correct config file from `config/env/`.

> **Note:** `portfolio` supports `TEST_ENV=local` (`http://localhost:3000/`), `qa`, and `prod` (`https://gulshan-sdet.in/`) directly via `envBaseUrls` in `products/portfolio/config/portfolio.config.ts`. `config/env/` currently only includes `qa.ts` (used by `saucedemo`).

**Linux / Mac:**
```bash
TEST_ENV=qa npm run test:saucedemo
TEST_ENV=qa npm run test:portfolio
```

**Windows (PowerShell):**
```powershell
$env:TEST_ENV="qa"; npm run test:saucedemo

# Portfolio — Local (http://localhost:3000/)
# Headed (shows browser windows)
$env:TEST_ENV="local"; $env:HEADLESS="false"; npm run test:portfolio

# Headless (faster, no browser windows)
$env:TEST_ENV="local"; $env:HEADLESS="true"; npm run test:portfolio

# Portfolio — Prod (https://gulshan-sdet.in/)
# Headed (shows browser windows)
$env:TEST_ENV="prod"; $env:HEADLESS="false"; npm run test:portfolio

# Headless (faster, no browser windows)
$env:TEST_ENV="prod"; $env:HEADLESS="true"; npm run test:portfolio
```

---

## 3. Browser Selection
Switch browsers without altering source code using `BROWSER` (`chromium` | `firefox` | `webkit`).

```bash
# Linux / Mac
BROWSER=firefox npm run test:saucedemo
```

```powershell
# Windows (PowerShell)
$env:BROWSER="firefox"; npm run test:saucedemo
```

---

## 4. Headed vs. Headless Mode
The framework runs **headed by default** for local visual debugging. For CI safety (like in Jenkins), it must be run in headless mode:

```bash
# Linux / Mac
HEADLESS=true npm run test:saucedemo
HEADLESS=true npm run test:portfolio
```

```powershell
# Windows (PowerShell)
$env:HEADLESS="true"; npm run test:saucedemo
$env:HEADLESS="true"; npm run test:portfolio
```
*(Note: The `Jenkinsfile` already explicitly sets `HEADLESS=true` for you, so it runs safely in CI without changes.)*

---

## 5. Tag Execution
Use Cucumber's `--tags` argument to filter which scenarios run. To avoid npm argument parsing bugs on Windows, it is safest to use `npx` directly for tag execution.

```bash
# Run only smoke tests
npx cucumber-js -p saucedemo --tags "@smoke"

# Run scenarios matching EITHER tag
npx cucumber-js -p portfolio --tags "@hero or @skills"

# Exclude a specific tag
npx cucumber-js -p saucedemo --tags "not @purchaseMultipleProduct"

# Run a single scenario by name
npx cucumber-js -p portfolio --name "Skills section has all expected category tabs"
```

---

## 6. Parallel Execution
Because each scenario receives a fresh Playwright Context, you can safely execute tests in parallel to drastically reduce execution time.

```bash
# Run with 4 parallel workers (use npx directly to avoid Windows/npm flag parsing issues)
npx cucumber-js -p saucedemo --parallel 4
```

---

## 7. Diagnostics (Traces & Video)
By default, Playwright Traces are saved *only on failure*. You can override this behavior or enable video recording.

```bash
# Linux / Mac: force traces on for ALL scenarios, and record video
TRACE=on RECORD_VIDEO=true npm run test:saucedemo
```

```powershell
# Windows (PowerShell)
$env:TRACE="on"; $env:RECORD_VIDEO="true"; npm run test:saucedemo
```

---

## 8. Reporting
Following test execution, Cucumber outputs a JSON file to `reports/`. To generate the rich HTML report:

```bash
npm run report
```
*(This strips ANSI color codes and `node_modules/` stack frames from `*-report.json`, then generates the HTML report in `reports/html-report/`. Failure screenshots, traces, and videos are saved under `reports/artifacts/`.)*

---

## 9. Docker Execution
For consistent, containerized execution:

```bash
# Build
docker build -t playgenie .

# Run all saucedemo tests
docker run --rm playgenie

# Run with custom tags
docker run --rm playgenie npm run test:saucedemo -- --tags "@smoke"
```

---

## 10. Logging
Winston logs are written to:
- **Console** — colorized locally, plain aligned text in CI/Jenkins
- `logs/error.log` — errors only (includes failed step, URL, trace path, and sanitized error)
- `logs/combined.log` — all enabled levels (`RUN START`/`RUN END` banners, scenario lifecycle, actions, and end-of-run feature summary table)

Each scenario line includes `[pid:<pid>] [<id8>]`. The `<id8>` prefix matches the first 8 characters of `reports/artifacts/trace-<id>.zip`.

Default log level is **`info`**. Control level or format via environment variables:
```bash
# Linux / Mac — include debug locator/step timing logs
LOG_LEVEL=debug npm run test:saucedemo

# Structured JSON output (for log aggregators like ELK/Datadog/Loki)
LOG_FORMAT=json npm run test:saucedemo
```

```powershell
# Windows (PowerShell)
$env:LOG_LEVEL="debug"; npm run test:saucedemo
$env:LOG_FORMAT="json"; npm run test:saucedemo
```

> **Feature Execution Summary:** Registered via `./core/reporting/summary-formatter.js` in `cucumber.js`. At the end of every run (after all parallel workers finish), it automatically logs a single aligned table (`Passed`, `Failed`, `Skipped`, `Total`, `Duration`) per feature file to both the console and `logs/combined.log`.

**Logging ownership standard:**
- `core/browser/hooks.ts` owns scenario/step lifecycle (`START`, `PASS`/`FAIL` + duration, failed step, URL, trace path, sanitized error)
- `core/pages/BasePage.ts` logs Playwright actions at `debug` level (1 line with elapsed ms)
- Page objects & steps log only domain actions or meaningful runtime values (avoid duplicating Gherkin step text)
