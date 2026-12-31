module.exports = {
  portfolio: {
    parallel: 2,
    requireModule: ['tsx/cjs'],
    worldParameters: { product: 'portfolio' },

    // Keep retries disabled by default so flaky tests surface immediately.
    // To triage a known flaky test, add retryTagFilter: '@flaky' with retry: 1.
    retry: 0,

    // 1. Where are the feature files?
    paths: ['products/portfolio/features/**/*.feature'],
    // 2. Where are the step definitions and setup files?
    require: [
      'core/browser/**/*.ts',
      'core/utils/**/*.ts',
      'products/portfolio/steps/**/*.ts',
      'products/portfolio/support/**/*.ts',
    ],

    // 3. How should the output look?
    format: ['json:reports/portfolio-report.json', './core/reporting/summary-formatter.js'],
  },

  saucedemo: {
    parallel: 3,
    requireModule: ['tsx/cjs'],
    worldParameters: { product: 'saucedemo' },

    // Keep retries disabled by default so flaky tests surface immediately.
    // To triage a known flaky test, add retryTagFilter: '@flaky' with retry: 1.
    retry: 0,

    // 1. Where are the feature files?
    paths: ['products/saucedemo/features/**/*.feature'],
    // 2. Where are the step definitions and setup files?
    require: [
      'core/browser/**/*.ts',
      'core/utils/**/*.ts',
      'products/saucedemo/steps/**/*.ts',
      'products/saucedemo/support/**/*.ts',
    ],

    // 3. How should the output look?
    format: ['json:reports/saucedemo-report.json', './core/reporting/summary-formatter.js'],
  },
};
