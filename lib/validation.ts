/**
 * Input sanitization and validation utilities.
 * Prevents XSS, injection, and malformed data from entering the app.
 */

// ── XSS / Injection Sanitization ──────────────────────────────────────

/** Strip HTML tags and dangerous characters from user input */
export function sanitizeText(input: string, maxLength = 2000): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[<>]/g, '') // Strip angle brackets (basic XSS prevention)
    .replace(/javascript:/gi, '') // Strip javascript: protocol
    .replace(/on\w+=/gi, '') // Strip inline event handlers
    .replace(/data:/gi, '') // Strip data: protocol
    .trim()
    .slice(0, maxLength);
}

/** Sanitize display name — letters, numbers, spaces, hyphens, apostrophes only */
export function sanitizeDisplayName(input: string): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[^a-zA-Z0-9\s\-'.\u00C0-\u024F\u1E00-\u1EFF]/g, '') // Allow unicode letters
    .trim()
    .slice(0, 50);
}

/** Sanitize a numeric string (for cost/amount fields) */
export function sanitizeNumericInput(input: string): string {
  if (typeof input !== 'string') return '0';
  // Allow only digits, one decimal point, and leading negative
  const cleaned = input.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length > 2) {
    return parts[0] + '.' + parts.slice(1).join('');
  }
  return cleaned;
}

// ── Validation Helpers ────────────────────────────────────────────────

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateEmail(email: string): ValidationResult {
  if (!email || !email.trim()) {
    return { valid: false, error: 'Email is required' };
  }
  const trimmed = email.trim();
  if (trimmed.length > 320) {
    return { valid: false, error: 'Email is too long' };
  }
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(trimmed)) {
    return { valid: false, error: 'Please enter a valid email address' };
  }
  return { valid: true };
}

export function validatePassword(password: string): ValidationResult {
  if (!password) {
    return { valid: false, error: 'Password is required' };
  }
  if (password.length < 6) {
    return { valid: false, error: 'Password must be at least 6 characters' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Password is too long' };
  }
  return { valid: true };
}

export function validateQuitDate(dateStr: string): ValidationResult {
  if (!dateStr || !dateStr.trim()) {
    return { valid: false, error: 'Quit date is required' };
  }
  // Expect YYYY-MM-DD format
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(dateStr.trim())) {
    return { valid: false, error: 'Please use YYYY-MM-DD format' };
  }
  const parsed = new Date(dateStr.trim() + 'T00:00:00');
  if (isNaN(parsed.getTime())) {
    return { valid: false, error: 'Invalid date' };
  }
  if (parsed > new Date()) {
    return { valid: false, error: 'Quit date cannot be in the future' };
  }
  // Don't allow dates more than 10 years in the past
  const tenYearsAgo = new Date();
  tenYearsAgo.setFullYear(tenYearsAgo.getFullYear() - 10);
  if (parsed < tenYearsAgo) {
    return { valid: false, error: 'Date seems too far in the past' };
  }
  return { valid: true };
}

export function validateCostPerDay(value: string): ValidationResult {
  const num = parseFloat(value);
  if (isNaN(num) || num < 0) {
    return { valid: false, error: 'Please enter a valid amount' };
  }
  if (num > 10000) {
    return { valid: false, error: 'Amount seems too high' };
  }
  return { valid: true };
}

export function validateChatMessage(text: string): ValidationResult {
  if (!text || !text.trim()) {
    return { valid: false, error: 'Message cannot be empty' };
  }
  if (text.trim().length > 2000) {
    return { valid: false, error: 'Message is too long (max 2000 characters)' };
  }
  return { valid: true };
}

export function validateDisplayName(name: string): ValidationResult {
  if (name && name.trim().length > 50) {
    return { valid: false, error: 'Name is too long (max 50 characters)' };
  }
  return { valid: true };
}

export function validateNotes(notes: string): ValidationResult {
  if (notes && notes.length > 1000) {
    return { valid: false, error: 'Notes are too long (max 1000 characters)' };
  }
  return { valid: true };
}
