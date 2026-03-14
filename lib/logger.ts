/**
 * Structured logger with level filtering, breadcrumbs, and contextual metadata.
 * In production builds, debug/info logs are suppressed.
 *
 * Production features:
 * - Level-based filtering
 * - Breadcrumb trail for crash debugging
 * - Performance timing helpers
 * - Structured JSON output
 * - Error stack trace normalization
 */

import { env } from './env';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const MIN_LEVEL: LogLevel = env.IS_DEV ? 'debug' : 'warn';

function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= LOG_LEVELS[MIN_LEVEL];
}

function formatMessage(level: LogLevel, tag: string, message: string, data?: unknown): string {
  const timestamp = new Date().toISOString();
  const prefix = `[${timestamp}] [${level.toUpperCase()}] [${tag}]`;
  return data
    ? `${prefix} ${message} ${JSON.stringify(data)}`
    : `${prefix} ${message}`;
}

// ── Breadcrumbs ───────────────────────────────────────────────────────

interface Breadcrumb {
  timestamp: string;
  level: LogLevel;
  tag: string;
  message: string;
  data?: unknown;
}

const MAX_BREADCRUMBS = 50;
const breadcrumbs: Breadcrumb[] = [];

function addBreadcrumb(level: LogLevel, tag: string, message: string, data?: unknown) {
  breadcrumbs.push({
    timestamp: new Date().toISOString(),
    level,
    tag,
    message,
    data,
  });
  if (breadcrumbs.length > MAX_BREADCRUMBS) {
    breadcrumbs.shift();
  }
}

/** Get the most recent breadcrumbs for crash reporting */
export function getBreadcrumbs(): ReadonlyArray<Breadcrumb> {
  return [...breadcrumbs];
}

/** Clear all breadcrumbs (e.g., after sending a crash report) */
export function clearBreadcrumbs(): void {
  breadcrumbs.length = 0;
}

// ── Performance Timing ────────────────────────────────────────────────

const timers = new Map<string, number>();

/** Start a performance timer */
export function timerStart(label: string): void {
  timers.set(label, Date.now());
}

/** End a timer and log the duration. Returns duration in ms. */
export function timerEnd(label: string, tag = 'Perf'): number {
  const start = timers.get(label);
  if (!start) {
    if (env.IS_DEV) {
      console.warn(`[Perf] Timer "${label}" was never started`);
    }
    return 0;
  }
  timers.delete(label);
  const duration = Date.now() - start;

  if (shouldLog('debug')) {
    console.log(formatMessage('debug', tag, `${label} completed in ${duration}ms`));
  }

  // Warn on slow operations (> 5s)
  if (duration > 5000) {
    addBreadcrumb('warn', tag, `Slow operation: ${label}`, { durationMs: duration });
    if (shouldLog('warn')) {
      console.warn(formatMessage('warn', tag, `Slow operation: ${label} took ${duration}ms`));
    }
  }

  return duration;
}

// ── Error Normalization ───────────────────────────────────────────────

function normalizeError(error: unknown): Record<string, unknown> {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack
        ?.split('\n')
        .slice(0, 8)
        .map(line => line.trim()),
    };
  }
  if (typeof error === 'string') {
    return { message: error };
  }
  if (typeof error === 'object' && error !== null) {
    try {
      return JSON.parse(JSON.stringify(error));
    } catch {
      return { message: String(error) };
    }
  }
  return { message: String(error) };
}

// ── Logger Factory ────────────────────────────────────────────────────

function createLogger(tag: string) {
  return {
    debug(message: string, data?: unknown) {
      addBreadcrumb('debug', tag, message, data);
      if (shouldLog('debug')) {
        console.log(formatMessage('debug', tag, message, data));
      }
    },
    info(message: string, data?: unknown) {
      addBreadcrumb('info', tag, message, data);
      if (shouldLog('info')) {
        console.info(formatMessage('info', tag, message, data));
      }
    },
    warn(message: string, data?: unknown) {
      addBreadcrumb('warn', tag, message, data);
      if (shouldLog('warn')) {
        console.warn(formatMessage('warn', tag, message, data));
      }
    },
    error(message: string, error?: unknown) {
      const errorData = normalizeError(error);
      addBreadcrumb('error', tag, message, errorData);
      if (shouldLog('error')) {
        console.error(formatMessage('error', tag, message, errorData));
      }
    },
    /** Time an async operation */
    async time<T>(label: string, operation: () => Promise<T>): Promise<T> {
      timerStart(label);
      try {
        const result = await operation();
        timerEnd(label, tag);
        return result;
      } catch (error) {
        const duration = timerEnd(label, tag);
        addBreadcrumb('error', tag, `${label} failed after ${duration}ms`, normalizeError(error));
        throw error;
      }
    },
  };
}

/** Create a scoped logger: `const log = logger('ChatScreen')` */
export const logger = createLogger;
