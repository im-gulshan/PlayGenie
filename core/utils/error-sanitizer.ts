// eslint-disable-next-line no-control-regex
const ANSI_REGEX = /\x1b\[[0-9;]*m/g;

/**
 * Strip ANSI escape codes and noisy node_modules stack frames so logs and
 * HTML reports show only the readable error message and project source lines.
 */
export function sanitizeErrorMessage(message: string): string {
  return message
    .replace(ANSI_REGEX, '')
    .split('\n')
    .filter((line) => !/^\s+at\s+.*node_modules[\\/]/.test(line))
    .join('\n')
    .trim();
}
