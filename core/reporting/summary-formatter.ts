import * as path from 'path';
import type * as messages from '@cucumber/messages';
import { SummaryFormatter, Status } from '@cucumber/cucumber';
import { Logger } from '../utils/logger';

interface FeatureStats {
  passed: number;
  failed: number;
  skipped: number;
  durationMs: number;
}

const summaryFileLogger = new Logger('Summary', { console: false });

/**
 * Custom Cucumber SummaryFormatter that:
 * 1. Prints Cucumber's standard Failures / Warnings / scenario count summary
 * 2. Prints an aligned, feature-wise execution table line-by-line via `this.log()`
 *    (Cucumber's awaited stdout stream)
 * 3. Writes the same table as one multi-line entry to `logs/combined.log` only
 */
export default class FeatureSummaryFormatter extends SummaryFormatter {
  override logSummary(testRunDuration: messages.Duration): void {
    super.logSummary(testRunDuration);

    const statsByFeature = new Map<string, FeatureStats>();

    for (const attempt of this.eventDataCollector.getTestCaseAttempts()) {
      if (attempt.willBeRetried) continue;

      const featureName = path.basename(attempt.pickle.uri);
      const status = attempt.worstTestStepResult.status;

      let durationMs = 0;
      for (const result of Object.values(attempt.stepResults)) {
        const d = result.duration;
        if (d) {
          durationMs += (d.seconds ?? 0) * 1000 + (d.nanos ?? 0) / 1e6;
        }
      }

      const stats = statsByFeature.get(featureName) ?? {
        passed: 0,
        failed: 0,
        skipped: 0,
        durationMs: 0,
      };

      if (status === Status.PASSED) {
        stats.passed += 1;
      } else if (status === Status.FAILED) {
        stats.failed += 1;
      } else {
        stats.skipped += 1;
      }

      stats.durationMs += durationMs;
      statsByFeature.set(featureName, stats);
    }

    if (statsByFeature.size === 0) return;

    const entries = [...statsByFeature.entries()].sort(([a], [b]) => a.localeCompare(b));
    const nameWidth = Math.max('Feature'.length, ...entries.map(([name]) => name.length)) + 2;

    const formatRow = (
      feature: string,
      passed: number | string,
      failed: number | string,
      skipped: number | string,
      total: number | string,
      duration: string,
    ): string =>
      `  ${feature.padEnd(nameWidth)}${String(passed).padStart(7)}${String(failed).padStart(8)}${String(skipped).padStart(9)}${String(total).padStart(7)}${duration.padStart(10)}`;

    const header = formatRow('Feature', 'Passed', 'Failed', 'Skipped', 'Total', 'Duration');
    const divider = `  ${'-'.repeat(header.length - 2)}`;

    let totalPassed = 0;
    let totalFailed = 0;
    let totalSkipped = 0;
    let totalDurationMs = 0;

    const rows = entries.map(([name, s]) => {
      const total = s.passed + s.failed + s.skipped;
      totalPassed += s.passed;
      totalFailed += s.failed;
      totalSkipped += s.skipped;
      totalDurationMs += s.durationMs;
      return formatRow(
        name,
        s.passed,
        s.failed,
        s.skipped,
        total,
        `${(s.durationMs / 1000).toFixed(1)}s`,
      );
    });

    const grandTotal = totalPassed + totalFailed + totalSkipped;
    const totalRow = formatRow(
      'TOTAL',
      totalPassed,
      totalFailed,
      totalSkipped,
      grandTotal,
      `${(totalDurationMs / 1000).toFixed(1)}s`,
    );

    const lines = ['Feature Execution Summary', header, divider, ...rows, divider, totalRow];

    // Write to terminal line-by-line via Cucumber's awaited stdout stream
    this.log('\n');
    for (const line of lines) {
      this.log(`${line}\n`);
    }
    this.log('\n');

    // Write once to logs/combined.log without duplicating to stdout
    summaryFileLogger.info(lines.join('\n'));
  }
}
