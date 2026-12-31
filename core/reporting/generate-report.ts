import { generate } from 'multiple-cucumber-html-reporter';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { Logger } from '../utils/logger';
import { sanitizeErrorMessage } from '../utils/error-sanitizer';

interface RunMeta {
  browserName?: string;
  browserVersion?: string;
  env?: string;
  startedAt?: string;
}

const logger = new Logger('ReportGenerator');
const reportsDir = path.resolve(__dirname, '../../reports');
const stagingDir = path.join(reportsDir, '.sanitized');
const runMetaPath = path.join(reportsDir, 'run-meta.json');

function sanitizeResultErrors(items: Array<{ result?: { error_message?: unknown } }> | undefined) {
  if (!items) return;
  for (const item of items) {
    if (typeof item.result?.error_message === 'string') {
      item.result.error_message = sanitizeErrorMessage(item.result.error_message);
    }
  }
}

function readRunMeta(): RunMeta {
  if (!fs.existsSync(runMetaPath)) return {};
  try {
    return JSON.parse(fs.readFileSync(runMetaPath, 'utf8')) as RunMeta;
  } catch (err) {
    logger.warn(`Failed to parse run-meta.json: ${(err as Error).message}`);
    return {};
  }
}

if (!fs.existsSync(reportsDir)) {
  logger.warn(`Reports directory does not exist: ${reportsDir}. Nothing to generate.`);
  process.exit(0);
}

const jsonFiles = fs.readdirSync(reportsDir).filter((f) => f.endsWith('-report.json'));
if (jsonFiles.length === 0) {
  logger.warn(`No *-report.json files found in ${reportsDir}. Nothing to generate.`);
  process.exit(0);
}

fs.rmSync(stagingDir, { recursive: true, force: true });
fs.mkdirSync(stagingDir, { recursive: true });

let validCount = 0;
for (const file of jsonFiles) {
  const srcPath = path.join(reportsDir, file);
  try {
    const features = JSON.parse(fs.readFileSync(srcPath, 'utf8'));
    if (!Array.isArray(features)) {
      logger.warn(`Skipping ${file}: root JSON is not an array.`);
      continue;
    }

    for (const feature of features) {
      for (const element of feature.elements ?? []) {
        sanitizeResultErrors(element.before);
        sanitizeResultErrors(element.steps);
        sanitizeResultErrors(element.after);
      }
    }

    // Write sanitized copy to staging dir so raw Cucumber JSON remains untouched.
    fs.writeFileSync(path.join(stagingDir, file), JSON.stringify(features), 'utf8');
    validCount += 1;
  } catch (err) {
    logger.warn(`Skipping malformed report file ${file}: ${(err as Error).message}`);
  }
}

if (validCount === 0) {
  fs.rmSync(stagingDir, { recursive: true, force: true });
  logger.warn('No valid Cucumber JSON report files remained after validation.');
  process.exit(0);
}

const meta = readRunMeta();
const browserName = meta.browserName || process.env.BROWSER || 'chromium';
const browserVersion = meta.browserVersion || 'unknown';
const targetEnv = meta.env || process.env.TEST_ENV || 'qa';
const reportTz = process.env.REPORT_TZ || 'UTC';

try {
  generate({
    jsonDir: stagingDir,
    reportPath: path.resolve(reportsDir, 'html-report'),
    metadata: {
      browser: {
        name: browserName,
        version: browserVersion,
      },
      device: process.env.CI ? 'CI Runner' : os.hostname(),
      platform: {
        name: process.platform,
        version: process.version,
      },
    },
    customData: {
      title: 'PlayGenie Execution Report',
      data: [
        { label: 'Project', value: 'PlayGenie' },
        { label: 'Environment', value: targetEnv },
        { label: 'Browser', value: `${browserName} (${browserVersion})` },
        {
          label: 'Execution Date',
          value: `${new Date().toLocaleString('en-US', {
            timeZone: reportTz,
            dateStyle: 'medium',
            timeStyle: 'medium',
          })} (${reportTz})`,
        },
      ],
    },
  });
} finally {
  fs.rmSync(stagingDir, { recursive: true, force: true });
}
