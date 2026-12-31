// eslint-disable-next-line no-control-regex
const ANSI_REGEX = /\x1b\[[0-9;]*m/g;

function redactConfiguredSecrets(message: string): string {
  const secretKeys = ['SAUCE_PASSWORD'];
  let result = message;

  for (const key of secretKeys) {
    const secret = process.env[key];
    if (secret && secret.length >= 4) {
      result = result.split(secret).join('***REDACTED***');
    }
  }

  return result;
}

/**
 * Strip ANSI escape codes, redact known secrets from env, and drop noisy
 * node_modules stack frames so logs and HTML reports stay readable and safe.
 */
export function sanitizeErrorMessage(message: string): string {
  return redactConfiguredSecrets(message)
    .replace(ANSI_REGEX, '')
    .split('\n')
    .filter((line) => !/^\s+at\s+.*node_modules[\\/]/.test(line))
    .join('\n')
    .trim();
}
