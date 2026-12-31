// @ts-check
import * as fs from 'node:fs';
import * as path from 'node:path';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const productsDir = path.resolve(import.meta.dirname, 'products');
const productNames = fs.existsSync(productsDir)
  ? fs
      .readdirSync(productsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
  : [];

const productIsolationRules = productNames.flatMap((product) => {
  const siblings = productNames.filter((name) => name !== product);
  const siblingPatterns = siblings.flatMap((sibling) => [
    {
      group: [`@products/${sibling}`, `@products/${sibling}/*`],
      message: `Product "${product}" must not import from sibling product "${sibling}".`,
    },
    {
      group: [`**/${sibling}/**`, `../${sibling}/*`, `../../${sibling}/*`],
      message: `Product "${product}" must not import from sibling product "${sibling}".`,
    },
  ]);

  return [
    {
      files: [`products/${product}/**/*.ts`],
      rules: {
        'no-restricted-imports': ['error', { patterns: siblingPatterns }],
      },
    },
    {
      // Combine sibling-product isolation with step-specific import rules so neither overrides the other.
      files: [`products/${product}/steps/**/*.ts`],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: siblingPatterns,
            paths: [
              {
                name: '@cucumber/cucumber',
                importNames: ['Given', 'When', 'Then'],
                message: 'Import Given/When/Then from ../support/steps to preserve typed World.',
              },
              {
                name: '@core/utils/logger',
                message: 'Use this.logger in step files instead of importing Logger directly.',
              },
            ],
          },
        ],
      },
    },
  ];
});

export default tseslint.config(
  // ESLint's recommended rules
  js.configs.recommended,

  // typescript-eslint recommended rules
  ...tseslint.configs.recommended,

  // Custom rules for framework source files
  {
    files: ['**/*.ts'],
    rules: {
      '@typescript-eslint/no-unused-vars': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-require-imports': 'off',
      'no-console': 'error',
    },
  },

  // Enforce core/ stays strictly product-agnostic
  {
    files: ['core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@products/*', '**/products/**'],
              message: 'core/ must remain product-agnostic and never import from products/.',
            },
          ],
        },
      ],
    },
  },

  // Enforce strict product-to-product isolation (and step-file rules without overriding siblings)
  ...productIsolationRules,

  // CommonJS loader shims and root cucumber config
  {
    files: ['core/**/*.js', 'cucumber.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        require: 'readonly',
        module: 'readonly',
      },
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },

  // Global ignores
  {
    ignores: ['dist/', 'node_modules/', 'reports/', 'logs/', 'scratch/', '.playwright-mcp/'],
  },
);
