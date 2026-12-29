import { generate } from 'multiple-cucumber-html-reporter';
import * as fs from 'fs';
import * as path from 'path';
import { sanitizeErrorMessage } from '../utils/error-sanitizer';

const reportsDir = path.resolve(__dirname, '../../reports');

for (const file of fs.readdirSync(reportsDir).filter((f) => f.endsWith('-report.json'))) {
  const filePath = path.join(reportsDir, file);
  const features = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  let changed = false;

  for (const feature of features) {
    for (const element of feature.elements ?? []) {
      for (const step of element.steps ?? []) {
        const msg = step.result?.error_message;
        if (typeof msg === 'string') {
          const clean = sanitizeErrorMessage(msg);
          if (clean !== msg) {
            step.result.error_message = clean;
            changed = true;
          }
        }
      }
    }
  }

  if (changed) fs.writeFileSync(filePath, JSON.stringify(features), 'utf8');
}

/**
 * Report generator using multiple-cucumber-html-reporter.
 *
 * Automatically discovers all *-report.json files in the reports/ directory,
 * making it product-agnostic. Generates a modern, interactive HTML report
 * with metadata about the execution environment.
 *
 * Usage: npm run report
 */
generate({
  jsonDir: reportsDir,
  reportPath: path.resolve(__dirname, '../../reports/html-report'),
  metadata: {
    browser: {
      name: process.env.BROWSER || 'chromium',
      version: 'latest',
    },
    device: 'Local Test Machine',
    platform: {
      name: process.platform,
      version: process.version,
    },
  },
  customData: {
    title: 'PlayGenie Execution Report',
    data: [
      { label: 'Project', value: 'PlayGenie' },
      { label: 'Environment', value: process.env.TEST_ENV || 'qa' },
      { label: 'Browser', value: process.env.BROWSER || 'chromium' },
      {
        label: 'Execution Date',
        value: new Date().toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          dateStyle: 'medium',
          timeStyle: 'medium',
        }),
      },
    ],
  },
});
