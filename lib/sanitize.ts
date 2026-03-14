/**
 * Input sanitization module — dedicated layer for cleaning user input.
 * Complements validation.ts (which checks correctness) by focusing on
 * stripping dangerous content before it reaches storage or APIs.
 *
 * Production rules:
 * - Never trust user input
 * - Sanitize BEFORE validation, storage, or API calls
 * - Log sanitization actions for abuse detection
 */

import { logger } from './logger';

const log = logger('Sanitize');

// ── Core Sanitizers ───────────────────────────────────────────────────

/** Strip XSS vectors, script injection, and protocol abuse from text */
export function sanitizeHtml(input: unknown): string {
  if (typeof input !== 'string') return '';
  const original = input;
  const cleaned = input
    .replace(/<script[\s\S]*?<\/script>/gi, '')     // Full script tags
    .replace(/<style[\s\S]*?<\/style>/gi, '')        // Full style tags
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')      // Iframes
    .replace(/<object[\s\S]*?<\/object>/gi, '')      // Object tags
    .replace(/<embed[\s\S]*?>/gi, '')                // Embed tags
    .replace(/<[^>]*>/g, '')                         // All remaining HTML tags
    .replace(/javascript\s*:/gi, '')                 // javascript: protocol
    .replace(/vbscript\s*:/gi, '')                   // vbscript: protocol
    .replace(/data\s*:[^,]*,/gi, '')                 // data: protocol payloads
    .replace(/on\w+\s*=/gi, '')                      // Inline event handlers
    .replace(/expression\s*\(/gi, '')                // CSS expression()
    .replace(/url\s*\(\s*['"]?\s*javascript/gi, '') // CSS url(javascript:)
    .trim();

  if (cleaned !== original.trim()) {
    log.warn('Sanitized potentially dangerous input', {
      removedChars: original.length - cleaned.length,
    });
  }

  return cleaned;
}

/** Sanitize for safe inclusion in JSON strings (escape control chars) */
export function sanitizeForJson(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
    .replace(/[\x00-\x1f\x7f]/g, ''); // Strip control characters
}

/** Sanitize a URL — only allow http/https protocols */
export function sanitizeUrl(input: unknown): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim();
  try {
    const url = new URL(trimmed);
    if (!['http:', 'https:'].includes(url.protocol)) {
      log.warn('Blocked non-http URL', { protocol: url.protocol });
      return '';
    }
    return url.toString();
  } catch {
    return '';
  }
}

/** Remove null bytes and other binary-unsafe characters */
export function sanitizeBinary(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.replace(/\0/g, '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
}

// ── Specialized Sanitizers ────────────────────────────────────────────

/** Sanitize a search query — strip operators that could abuse search */
export function sanitizeSearchQuery(input: unknown, maxLength = 200): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[<>{}[\]\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/** Sanitize an ID string — alphanumeric, hyphens, underscores only */
export function sanitizeId(input: unknown, maxLength = 128): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[^a-zA-Z0-9\-_]/g, '')
    .slice(0, maxLength);
}

/** Deep-sanitize an object's string values recursively */
export function sanitizeObject<T extends Record<string, unknown>>(
  obj: T,
  maxDepth = 5
): T {
  if (maxDepth <= 0) return obj;

  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      result[key] = sanitizeHtml(value);
    } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      result[key] = sanitizeObject(value as Record<string, unknown>, maxDepth - 1);
    } else if (Array.isArray(value)) {
      result[key] = value.map(item =>
        typeof item === 'string'
          ? sanitizeHtml(item)
          : typeof item === 'object' && item !== null
          ? sanitizeObject(item as Record<string, unknown>, maxDepth - 1)
          : item
      );
    } else {
      result[key] = value;
    }
  }
  return result as T;
}

// ── Rate-limit aware sanitizer ────────────────────────────────────────

const recentSanitizations = new Map<string, number>();
const ABUSE_THRESHOLD = 10; // More than 10 sanitized inputs in 60s = suspicious
const ABUSE_WINDOW_MS = 60_000;

/**
 * Track sanitization frequency for abuse detection.
 * Call this after sanitizing user input to detect automated abuse.
 */
export function trackSanitization(userId: string): { suspicious: boolean } {
  const key = `sanitize_${userId}`;
  const now = Date.now();
  const count = recentSanitizations.get(key) || 0;

  // Clean old entries every 100 calls
  if (recentSanitizations.size > 100) {
    recentSanitizations.clear();
  }

  recentSanitizations.set(key, count + 1);

  // Reset after window
  setTimeout(() => {
    const current = recentSanitizations.get(key) || 0;
    if (current > 0) {
      recentSanitizations.set(key, current - 1);
    }
  }, ABUSE_WINDOW_MS);

  if (count + 1 > ABUSE_THRESHOLD) {
    log.warn('Suspicious sanitization frequency detected', { userId, count: count + 1 });
    return { suspicious: true };
  }

  return { suspicious: false };
}
