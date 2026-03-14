/**
 * Shared API utilities — retry logic, timeout handling, response normalization.
 * Used by all network-calling code (OpenRouter, Supabase, future APIs).
 *
 * Production patterns:
 * - Exponential backoff with jitter
 * - Request deduplication
 * - Typed error responses
 * - Timeout wrapping
 * - Response caching
 */

import { logger } from './logger';

const log = logger('ApiUtils');

// ── Types ─────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  ok: boolean;
  data: T | null;
  error: ApiError | null;
  status: number;
  retryable: boolean;
}

export interface ApiError {
  code: string;
  message: string;
  status: number;
  retryable: boolean;
}

export interface RetryConfig {
  /** Maximum number of retry attempts */
  maxRetries: number;
  /** Base delay in ms (doubles each attempt) */
  baseDelayMs: number;
  /** Maximum delay cap in ms */
  maxDelayMs: number;
  /** Which HTTP status codes to retry on */
  retryOnStatus: number[];
  /** Whether to retry on network errors */
  retryOnNetworkError: boolean;
}

export interface TimeoutConfig {
  /** Request timeout in ms */
  timeoutMs: number;
  /** Label for logging */
  label: string;
}

// ── Defaults ──────────────────────────────────────────────────────────

export const DEFAULT_RETRY: RetryConfig = {
  maxRetries: 2,
  baseDelayMs: 1000,
  maxDelayMs: 10_000,
  retryOnStatus: [408, 429, 500, 502, 503, 504],
  retryOnNetworkError: true,
};

export const DEFAULT_TIMEOUT: TimeoutConfig = {
  timeoutMs: 30_000,
  label: 'api-request',
};

// ── Core: Fetch with Timeout ──────────────────────────────────────────

/**
 * Wrap a fetch call with an AbortController timeout.
 * Returns both the response and a cleanup function.
 */
export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  config: TimeoutConfig = DEFAULT_TIMEOUT
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
    log.warn(`Request timed out: ${config.label}`, { url, timeoutMs: config.timeoutMs });
  }, config.timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timeout);
  }
}

// ── Core: Retry with Exponential Backoff ──────────────────────────────

/**
 * Execute an async operation with retry logic and exponential backoff.
 * Includes jitter to prevent thundering herd.
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  config: Partial<RetryConfig> = {},
  label = 'operation'
): Promise<T> {
  const cfg: RetryConfig = { ...DEFAULT_RETRY, ...config };
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= cfg.maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      const isLastAttempt = attempt === cfg.maxRetries;
      const isRetryable = isRetryableError(error, cfg);

      if (isLastAttempt || !isRetryable) {
        log.error(`${label} failed after ${attempt + 1} attempt(s)`, lastError);
        throw lastError;
      }

      const delay = calculateBackoff(attempt, cfg.baseDelayMs, cfg.maxDelayMs);
      log.warn(`${label} failed (attempt ${attempt + 1}/${cfg.maxRetries + 1}), retrying in ${delay}ms`, {
        error: lastError.message,
      });

      await sleep(delay);
    }
  }

  throw lastError || new Error(`${label} failed`);
}

// ── Core: Fetch with Retry ────────────────────────────────────────────

/**
 * High-level fetch with timeout + retry + response normalization.
 * This is the recommended way to make API calls.
 */
export async function apiFetch<T = unknown>(
  url: string,
  options: RequestInit = {},
  config?: {
    retry?: Partial<RetryConfig>;
    timeout?: Partial<TimeoutConfig>;
    label?: string;
  }
): Promise<ApiResponse<T>> {
  const label = config?.label || 'api-fetch';
  const timeoutConfig: TimeoutConfig = { ...DEFAULT_TIMEOUT, ...config?.timeout, label };

  try {
    const result = await withRetry(
      async () => {
        const response = await fetchWithTimeout(url, options, timeoutConfig);

        if (!response.ok) {
          const isRetryable = DEFAULT_RETRY.retryOnStatus.includes(response.status);
          if (isRetryable) {
            throw new RetryableHttpError(response.status, response.statusText);
          }

          // Non-retryable HTTP error
          let errorBody = '';
          try {
            errorBody = await response.text();
          } catch {
            // ignore
          }

          return {
            ok: false,
            data: null,
            error: {
              code: `HTTP_${response.status}`,
              message: errorBody || response.statusText || 'Request failed',
              status: response.status,
              retryable: false,
            },
            status: response.status,
            retryable: false,
          } as ApiResponse<T>;
        }

        const data = await response.json();
        return {
          ok: true,
          data: data as T,
          error: null,
          status: response.status,
          retryable: false,
        } as ApiResponse<T>;
      },
      config?.retry,
      label
    );

    return result;
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === 'AbortError';
    const message = error instanceof Error ? error.message : 'Unknown error';

    return {
      ok: false,
      data: null,
      error: {
        code: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
        message: isTimeout ? `Request timed out after ${timeoutConfig.timeoutMs}ms` : message,
        status: 0,
        retryable: true,
      },
      status: 0,
      retryable: true,
    };
  }
}

// ── Response Helpers ──────────────────────────────────────────────────

/** Create a success response */
export function apiSuccess<T>(data: T, status = 200): ApiResponse<T> {
  return { ok: true, data, error: null, status, retryable: false };
}

/** Create an error response */
export function apiError(code: string, message: string, status = 500, retryable = false): ApiResponse<never> {
  return {
    ok: false,
    data: null,
    error: { code, message, status, retryable },
    status,
    retryable,
  };
}

/** Extract a user-friendly error message from an ApiResponse */
export function getErrorMessage(response: ApiResponse<unknown>, fallback = 'Something went wrong'): string {
  if (response.ok) return '';
  if (!response.error) return fallback;

  const { code, message } = response.error;

  // Map common codes to user-friendly messages
  const friendlyMessages: Record<string, string> = {
    TIMEOUT: 'The request took too long. Please check your connection and try again.',
    NETWORK_ERROR: 'Could not connect to the server. Please check your internet connection.',
    HTTP_401: 'Your session has expired. Please sign in again.',
    HTTP_403: 'You don\'t have permission to do that.',
    HTTP_404: 'The requested resource was not found.',
    HTTP_429: 'Too many requests. Please wait a moment and try again.',
    HTTP_500: 'Something went wrong on our end. Please try again later.',
    HTTP_503: 'The service is temporarily unavailable. Please try again in a few minutes.',
  };

  return friendlyMessages[code] || message || fallback;
}

// ── Request Deduplication ─────────────────────────────────────────────

const pendingRequests = new Map<string, Promise<unknown>>();

/**
 * Deduplicate concurrent identical requests.
 * If a request with the same key is already in-flight, return its promise.
 */
export async function deduplicatedFetch<T>(
  key: string,
  fetcher: () => Promise<T>
): Promise<T> {
  const existing = pendingRequests.get(key);
  if (existing) {
    log.debug('Deduplicating request', { key });
    return existing as Promise<T>;
  }

  const promise = fetcher().finally(() => {
    pendingRequests.delete(key);
  });

  pendingRequests.set(key, promise);
  return promise;
}

// ── Simple In-Memory Cache ────────────────────────────────────────────

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();

/** Cache a value with TTL */
export function cacheSet<T>(key: string, data: T, ttlMs: number): void {
  cache.set(key, { data, expiresAt: Date.now() + ttlMs });

  // Evict old entries if cache grows too large
  if (cache.size > 100) {
    const now = Date.now();
    for (const [k, v] of cache.entries()) {
      if (v.expiresAt < now) cache.delete(k);
    }
  }
}

/** Get a cached value (returns null if expired or missing) */
export function cacheGet<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

/** Clear all cached values */
export function cacheClear(): void {
  cache.clear();
}

// ── Internals ─────────────────────────────────────────────────────────

class RetryableHttpError extends Error {
  constructor(public status: number, statusText: string) {
    super(`HTTP ${status}: ${statusText}`);
    this.name = 'RetryableHttpError';
  }
}

function isRetryableError(error: unknown, config: RetryConfig): boolean {
  if (error instanceof RetryableHttpError) {
    return config.retryOnStatus.includes(error.status);
  }
  if (error instanceof Error) {
    if (error.name === 'AbortError') return false; // Don't retry timeouts
    // Network errors are retryable
    if (config.retryOnNetworkError) {
      return error.message.includes('network') ||
        error.message.includes('fetch') ||
        error.message.includes('ECONNRESET') ||
        error.message.includes('ETIMEDOUT');
    }
  }
  return false;
}

function calculateBackoff(attempt: number, baseMs: number, maxMs: number): number {
  // Exponential backoff: base * 2^attempt
  const exponential = baseMs * Math.pow(2, attempt);
  // Add jitter: ±25%
  const jitter = exponential * (0.75 + Math.random() * 0.5);
  return Math.min(jitter, maxMs);
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
