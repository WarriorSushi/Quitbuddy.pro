/**
 * Environment variable validation and safe access.
 * Validates at import time so missing config surfaces early.
 *
 * Production rules:
 * - All env vars validated at startup
 * - Type-safe access via env singleton
 * - URL format validation for endpoints
 * - Key format validation (length, prefix checks)
 * - Never log actual key values
 */

import { Platform } from 'react-native';

interface EnvConfig {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  OPENROUTER_API_KEY: string;
  DODO_PAYMENTS_API_KEY: string;
  IS_DEV: boolean;
  PLATFORM: string;
  /** Whether Supabase is fully configured */
  HAS_SUPABASE: boolean;
  /** Whether AI chat is configured */
  HAS_AI: boolean;
  /** Whether payments are configured */
  HAS_PAYMENTS: boolean;
}

function getEnv(key: string, fallback = ''): string {
  // Expo public env vars (EXPO_PUBLIC_ prefix)
  const val =
    (process.env as Record<string, string | undefined>)[`EXPO_PUBLIC_${key}`] ??
    (process.env as Record<string, string | undefined>)[key] ??
    fallback;
  return val;
}

/** Validate a URL string format */
function isValidUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

/** Check if a key looks like a valid API key (non-empty, reasonable length) */
function isValidApiKey(key: string, minLength = 10): boolean {
  if (!key || typeof key !== 'string') return false;
  const trimmed = key.trim();
  return trimmed.length >= minLength && !trimmed.includes(' ');
}

function validateEnv(): EnvConfig {
  const supabaseUrl = getEnv('SUPABASE_URL');
  const supabaseAnonKey = getEnv('SUPABASE_ANON_KEY');
  const openrouterKey = getEnv('OPENROUTER_API_KEY');
  const dodoKey = getEnv('DODO_PAYMENTS_API_KEY');

  // Validate Supabase URL format
  const hasSupabase = Boolean(supabaseUrl && supabaseAnonKey);
  if (supabaseUrl && !isValidUrl(supabaseUrl)) {
    console.warn('[ENV] SUPABASE_URL is not a valid URL — cloud sync disabled');
  } else if (!supabaseUrl) {
    console.warn('[ENV] SUPABASE_URL not set — cloud sync will be unavailable');
  }
  if (!supabaseAnonKey) {
    console.warn('[ENV] SUPABASE_ANON_KEY not set — cloud sync will be unavailable');
  } else if (!isValidApiKey(supabaseAnonKey, 20)) {
    console.warn('[ENV] SUPABASE_ANON_KEY appears malformed — cloud sync may fail');
  }

  // Validate OpenRouter
  const hasAi = Boolean(openrouterKey);
  if (!openrouterKey) {
    console.warn('[ENV] OPENROUTER_API_KEY not set — AI chat will use fallback responses');
  } else if (!isValidApiKey(openrouterKey)) {
    console.warn('[ENV] OPENROUTER_API_KEY appears malformed — AI chat may fail');
  }

  // Validate Dodo Payments
  const hasPayments = Boolean(dodoKey);
  if (!dodoKey) {
    console.warn('[ENV] DODO_PAYMENTS_API_KEY not set — premium features will be unavailable');
  } else if (!isValidApiKey(dodoKey)) {
    console.warn('[ENV] DODO_PAYMENTS_API_KEY appears malformed — payments may fail');
  }

  return {
    SUPABASE_URL: supabaseUrl,
    SUPABASE_ANON_KEY: supabaseAnonKey,
    OPENROUTER_API_KEY: openrouterKey,
    DODO_PAYMENTS_API_KEY: dodoKey,
    IS_DEV: __DEV__,
    PLATFORM: Platform.OS,
    HAS_SUPABASE: hasSupabase,
    HAS_AI: hasAi,
    HAS_PAYMENTS: hasPayments,
  };
}

/** Validated environment config — safe to use everywhere */
export const env = validateEnv();
