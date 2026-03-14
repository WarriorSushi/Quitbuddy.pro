/**
 * Rate limiter for client-side throttling.
 * Prevents abuse of chat API and other expensive operations.
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const limits = new Map<string, RateLimitEntry>();

export interface RateLimitConfig {
  /** Maximum requests in the window */
  maxRequests: number;
  /** Window duration in milliseconds */
  windowMs: number;
}

/** Pre-defined rate limit configs */
export const RATE_LIMITS = {
  /** Chat messages: 15 per minute */
  CHAT_MESSAGE: { maxRequests: 15, windowMs: 60_000 } as RateLimitConfig,
  /** SOS messages: 5 per minute (more lenient but still protected) */
  SOS_MESSAGE: { maxRequests: 5, windowMs: 60_000 } as RateLimitConfig,
  /** Auth attempts: 5 per 5 minutes */
  AUTH_ATTEMPT: { maxRequests: 5, windowMs: 300_000 } as RateLimitConfig,
  /** Check-in submissions: 3 per minute */
  CHECKIN: { maxRequests: 3, windowMs: 60_000 } as RateLimitConfig,
  /** Profile updates: 10 per minute */
  PROFILE_UPDATE: { maxRequests: 10, windowMs: 60_000 } as RateLimitConfig,
} as const;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
}

/**
 * Check if an action is within its rate limit.
 * @param key - Unique identifier for the action (e.g., 'chat_message')
 * @param config - Rate limit configuration
 * @returns Whether the action is allowed and metadata
 */
export function checkRateLimit(key: string, config: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  const entry = limits.get(key);

  // No entry or window expired — allow and start new window
  if (!entry || now >= entry.resetAt) {
    limits.set(key, { count: 1, resetAt: now + config.windowMs });
    return { allowed: true, remaining: config.maxRequests - 1, retryAfterMs: 0 };
  }

  // Within window — check count
  if (entry.count < config.maxRequests) {
    entry.count++;
    return {
      allowed: true,
      remaining: config.maxRequests - entry.count,
      retryAfterMs: 0,
    };
  }

  // Rate limited
  return {
    allowed: false,
    remaining: 0,
    retryAfterMs: entry.resetAt - now,
  };
}

/** Reset a specific rate limit (useful after successful auth) */
export function resetRateLimit(key: string): void {
  limits.delete(key);
}

/** Clear all rate limits (useful on app reset) */
export function clearAllRateLimits(): void {
  limits.clear();
}
