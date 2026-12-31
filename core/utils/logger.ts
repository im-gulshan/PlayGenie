import winston from 'winston';
import * as path from 'path';

/**
 * Industry-standard logger built on Winston — singleton + child logger pattern.
 *
 * Architecture:
 * - A single root Winston instance is created once (module-level singleton)
 * - new Logger(context) returns a lightweight wrapper sharing the root's transports
 * - Safe for parallel Cucumber workers — no duplicate file handles
 *
 * Features:
 * - Levels: error, warn, info, http, debug (default: info; opt into debug via LOG_LEVEL=debug)
 * - Timestamps in YYYY-MM-DD HH:mm:ss format
 * - Aligned worker PID + context label: [pid:<pid>] [<id8>]
 * - Colorized level tags for local development (plain text in CI/Jenkins)
 * - Optional structured JSON output via LOG_FORMAT=json
 * - Optional file-only child loggers via { console: false }
 * - File output: logs/error.log (errors only) + logs/combined.log (all enabled levels)
 */

const customLevels = {
  levels: {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    debug: 4,
  },
  colors: {
    error: 'red',
    warn: 'yellow',
    info: 'green',
    http: 'magenta',
    debug: 'cyan',
  },
};

winston.addColors(customLevels.colors);

const logsDir = path.resolve(process.cwd(), 'logs');
const workerTag = `pid:${process.pid}`;

/** Determine log level from LOG_LEVEL (defaults to 'info' for clean signal-first logs). */
export function getLogLevel(): string {
  return process.env.LOG_LEVEL || 'info';
}

/**
 * Returns true when running in a CI/Jenkins environment.
 * Detection signals (any one is sufficient):
 *   - stdout is not a real TTY (piped/captured by Jenkins)
 *   - process.env.CI is set (GitHub Actions, CircleCI, etc.)
 *   - process.env.JENKINS_URL is set (Jenkins-specific)
 *   - process.env.BUILD_ID is set (set automatically by every Jenkins build)
 */
function isCI(): boolean {
  return (
    !process.stdout.isTTY || !!process.env.CI || !!process.env.JENKINS_URL || !!process.env.BUILD_ID
  );
}

/** Returns true when structured JSON log output is requested. */
function isJsonFormat(): boolean {
  return process.env.LOG_FORMAT?.toLowerCase() === 'json';
}

/** Filter that suppresses console output for file-only child loggers. */
const skipWhenNoConsole = winston.format((info) => (info.noConsole ? false : info));

/** Remove internal routing flag before serializing log payloads. */
const stripInternalFlags = winston.format((info) => {
  delete info.noConsole;
  return info;
});

/** Plain aligned text formatter used for log files and CI console output. */
function createPlainFormat() {
  return winston.format.printf(({ timestamp, level, message, stack, context }) => {
    const ctx = (context as string) || 'Global';
    const paddedLevel = `[${level.toUpperCase()}]`.padEnd(7);
    const base = `${timestamp} ${paddedLevel} [${workerTag}] [${ctx}] ${message}`;
    return stack ? `${base}\n${stack}` : base;
  });
}

/** JSON formatter for log aggregation tools (ELK, Datadog, Loki, etc.). */
function createJsonFormat() {
  return winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format((info) => {
      info.pid = process.pid;
      return info;
    })(),
    stripInternalFlags(),
    winston.format.json(),
  );
}

function createFileFormat() {
  if (isJsonFormat()) return createJsonFormat();
  return winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    stripInternalFlags(),
    createPlainFormat(),
  );
}

function createConsoleFormat() {
  if (isJsonFormat()) return winston.format.combine(skipWhenNoConsole(), createJsonFormat());
  if (isCI()) return winston.format.combine(skipWhenNoConsole(), createFileFormat());
  return winston.format.combine(
    skipWhenNoConsole(),
    winston.format.colorize({ level: true }),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.printf(({ timestamp, level, message, stack, context }) => {
      const ctx = (context as string) || 'Global';
      const base = `${timestamp} ${level} [${workerTag}] [${ctx}] ${message}`;
      return stack ? `${base}\n${stack}` : base;
    }),
  );
}

/**
 * Singleton root Winston logger — created once, shared by all Logger instances.
 * File transports are attached here, so there's only one set of file handles
 * per worker process.
 *
 * NOTE: Formatters are attached per transport (not on rootLogger) so that
 * `skipWhenNoConsole()` always runs before `stripInternalFlags()` removes
 * `info.noConsole` in JSON mode.
 */
const rootLogger = winston.createLogger({
  level: getLogLevel(),
  levels: customLevels.levels,
  transports: [
    new winston.transports.Console({ format: createConsoleFormat() }),
    new winston.transports.File({
      filename: path.join(logsDir, `error-${process.pid}.log`),
      level: 'error',
      format: createFileFormat(),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    new winston.transports.File({
      filename: path.join(logsDir, `combined-${process.pid}.log`),
      format: createFileFormat(),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
  ],
});

export interface LoggerOptions {
  /** Set to false to write only to log files (e.g. when a Cucumber formatter owns stdout). */
  console?: boolean;
}

/**
 * Logger class — lightweight wrapper around the singleton root logger.
 *
 * Each instance tags log entries with a context string (e.g., scenario ID)
 * but shares the root logger's transports and file handles.
 */
export class Logger {
  private childLogger: winston.Logger;

  constructor(
    private context: string = 'Global',
    options: LoggerOptions = {},
  ) {
    this.childLogger = rootLogger.child({
      context: this.context,
      ...(options.console === false ? { noConsole: true } : {}),
    });
  }

  info(msg: string): void {
    this.childLogger.info(msg);
  }

  error(msg: string, err?: Error): void {
    if (err) {
      this.childLogger.error(`${msg} — ${err.message}`, { stack: err.stack });
    } else {
      this.childLogger.error(msg);
    }
  }

  warn(msg: string): void {
    this.childLogger.warn(msg);
  }

  debug(msg: string): void {
    this.childLogger.debug(msg);
  }

  http(msg: string): void {
    this.childLogger.http(msg);
  }
}
