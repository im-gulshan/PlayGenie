import * as fs from 'fs';
import * as path from 'path';

const PRODUCT_NAME_REGEX = /^[a-z][a-z0-9-]*$/;

export function validateProductName(rawName: string): string {
  const normalized = rawName.trim().toLowerCase();
  if (!PRODUCT_NAME_REGEX.test(normalized)) {
    throw new Error(
      `Invalid product name "${rawName}". Must match ${PRODUCT_NAME_REGEX} (lowercase letters, digits, hyphens; start with a letter).`,
    );
  }
  return normalized;
}

export function toPascalCase(name: string): string {
  return name
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

export function scaffoldProduct(rawName: string, cwd: string = process.cwd()): void {
  const productName = validateProductName(rawName);
  const pascalName = toPascalCase(productName);
  const productDir = path.resolve(cwd, 'products', productName);

  if (fs.existsSync(productDir)) {
    throw new Error(`Product '${productName}' already exists at ${productDir}`);
  }

  const dirs = ['auth', 'config', 'data', 'features', 'pages', 'steps', 'support'];
  for (const dir of dirs) {
    fs.mkdirSync(path.join(productDir, dir), { recursive: true });
  }

  const templates: Record<string, string> = {
    'auth/setup.ts': `import 'dotenv/config';
import { chromium } from '@playwright/test';
import { StorageManager } from '@core/auth/storage-manager';
import { Logger } from '@core/utils/logger';
import config from '../config/${productName}.config';

const logger = new Logger('${pascalName}Auth');

async function globalSetup(): Promise<void> {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();

    // TODO: Implement login flow against config.baseUrl
    await page.goto(config.baseUrl, { waitUntil: 'domcontentloaded' });

    const statePath = StorageManager.getStoragePath('${productName}', config.envName, 'default');
    StorageManager.ensureStateDir();
    await context.storageState({ path: statePath });
    logger.info(\`Auth state saved to \${statePath}\`);
    await context.close();
  } finally {
    await browser.close();
  }
}

if (require.main === module) {
  globalSetup().catch((err: unknown) => {
    logger.error('Auth setup failed', err as Error);
    process.exit(1);
  });
}
`,

    [`config/${productName}.config.ts`]: `import { createProductConfig, ProductConfigBase, EnvironmentConfig } from '@config/global.config';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ${pascalName}Config extends ProductConfigBase {
  // Add product-specific fields here
}

const envName = process.env.TEST_ENV || 'qa';
const envConfig: EnvironmentConfig = require(\`../../../config/env/\${envName}\`).default;

const config = createProductConfig<${pascalName}Config>(envConfig, {
  productName: '${pascalName}',
  baseUrl: process.env.BASE_URL || 'https://example.com/',
});

export default config;
`,

    'data/index.ts': `import qaData from './qa.data';

const envName = process.env.TEST_ENV || 'qa';
const envMap = {
  qa: qaData,
} as const;

export const ${productName.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())}Data =
  envMap[envName as keyof typeof envMap] ?? qaData;
`,

    'data/qa.data.ts': `export default {
  sampleUser: 'standard_user',
};
`,

    'features/sample.feature': `@${productName} @smoke
Feature: Sample Feature
  As a user
  I want to interact with the application
  So that I can verify it works

  Scenario: Sample scenario
    Given I navigate to the sample page
    When I perform an action
    Then I should see the expected result
`,

    'pages/PageManager.ts': `import { Page } from '@playwright/test';
import { Logger } from '@core/utils/logger';
import { SamplePage } from './SamplePage';

export class PageManager {
  readonly samplePage: SamplePage;

  constructor(
    public readonly page: Page,
    private readonly logger: Logger,
  ) {
    this.samplePage = new SamplePage(this.page, this.logger);
  }
}
`,

    'pages/SamplePage.ts': `import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '@core/pages/BasePage';
import { Logger } from '@core/utils/logger';

export class SamplePage extends BasePage {
  private readonly heading: Locator;

  constructor(page: Page, logger?: Logger) {
    super(page, logger);
    this.heading = page.locator('h1');
  }

  async expectHeadingVisible(): Promise<void> {
    await expect(this.heading, 'Sample page heading should be visible').toBeVisible();
  }
}
`,

    'steps/sample.steps.ts': `import config from '../config/${productName}.config';
import { Given, When, Then } from '../support/steps';

Given('I navigate to the sample page', async function () {
  await this.pages.samplePage.navigateTo(config.baseUrl);
});

When('I perform an action', async function () {
  this.logger.info('Performing sample action');
});

Then('I should see the expected result', async function () {
  await this.pages.samplePage.expectHeadingVisible();
});
`,

    'support/hooks.ts': `import { Before } from '@cucumber/cucumber';
import { PageManager } from '../pages/PageManager';
import { ${pascalName}World } from './types';

Before(async function (this: ${pascalName}World) {
  this.sharedData.productName = '${productName}';
  this.pages = new PageManager(this.page, this.logger);
});
`,

    'support/steps.ts': `import { createTypedSteps } from '@core/browser/steps';
import { ${pascalName}World } from './types';

export const { Given, When, Then } = createTypedSteps<${pascalName}World>();
`,

    'support/types.ts': `import { CustomWorld } from '@core/browser/CustomWorld';
import { PageManager } from '../pages/PageManager';

export interface ${pascalName}SharedState {
  productName?: string;
}

export interface ${pascalName}World extends Omit<CustomWorld, 'sharedData'> {
  pages: PageManager;
  sharedData: ${pascalName}SharedState;
}
`,
  };

  for (const [filePath, content] of Object.entries(templates)) {
    fs.writeFileSync(path.join(productDir, filePath), content, 'utf8');
  }

  // Update cucumber.js using a whole-key regex (avoids substring collisions like "demo" vs "saucedemo").
  const cucumberJsPath = path.resolve(cwd, 'cucumber.js');
  if (fs.existsSync(cucumberJsPath)) {
    let cucumberJs = fs.readFileSync(cucumberJsPath, 'utf8');
    const keyRegex = new RegExp(`(^|\\n)\\s*['"]?${productName}['"]?\\s*:`);

    const profileKey = productName.includes('-') ? `'${productName}'` : productName;
    const newProfile = `  ${profileKey}: {
    parallel: 2,
    requireModule: ['tsx/cjs'],
    worldParameters: { product: '${productName}' },
    retry: 0,
    paths: ['products/${productName}/features/**/*.feature'],
    require: [
      'core/browser/**/*.ts',
      'core/utils/**/*.ts',
      'products/${productName}/steps/**/*.ts',
      'products/${productName}/support/**/*.ts',
    ],
    format: ['json:reports/${productName}-report.json', './core/reporting/summary-formatter.js'],
  }`;

    if (keyRegex.test(cucumberJs)) {
      process.stderr.write(`Profile '${productName}' already exists in cucumber.js\n`);
    } else {
      const lastBraceIndex = cucumberJs.lastIndexOf('}');
      if (lastBraceIndex !== -1) {
        const beforeBrace = cucumberJs.slice(0, lastBraceIndex).trimEnd();
        const lastChar = beforeBrace[beforeBrace.length - 1];
        const separator = lastChar === ',' || lastChar === '{' ? '\n\n' : ',\n\n';
        cucumberJs =
          beforeBrace + separator + newProfile + ',\n' + cucumberJs.slice(lastBraceIndex);
        fs.writeFileSync(cucumberJsPath, cucumberJs, 'utf8');
      }
    }
  }

  // Update package.json scripts
  const packageJsonPath = path.resolve(cwd, 'package.json');
  if (fs.existsSync(packageJsonPath)) {
    const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as {
      scripts?: Record<string, string>;
    };
    pkg.scripts = pkg.scripts ?? {};
    pkg.scripts[`test:${productName}`] = `cucumber-js -p ${productName}`;
    pkg.scripts[`auth:${productName}`] = `tsx products/${productName}/auth/setup.ts`;
    fs.writeFileSync(packageJsonPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
  }
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const nameArgIndex = args.indexOf('--name');

  if (nameArgIndex === -1 || !args[nameArgIndex + 1]) {
    process.stderr.write('Usage: npm run generate:product -- --name <productName>\n');
    process.exit(1);
  }

  try {
    const rawName = args[nameArgIndex + 1]!;
    scaffoldProduct(rawName);
    const productName = validateProductName(rawName);
    process.stdout.write(`✅ Successfully scaffolded product '${productName}'\n`);
    process.stdout.write(`Run tests: npm run test:${productName}\n`);
  } catch (err) {
    process.stderr.write(`${(err as Error).message}\n`);
    process.exit(1);
  }
}
