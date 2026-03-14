import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { logger } from './logger';

const log = logger('Storage');

const ONBOARDED_KEY = 'quitbuddy_onboarded';
const PROFILE_KEY = 'quitbuddy_profile';
const MESSAGES_KEY = 'quitbuddy_messages';
const THEME_KEY = 'quitbuddy_theme';
const CHECKINS_KEY = 'quitbuddy_checkins';
const ACHIEVEMENTS_KEY = 'quitbuddy_achievements';

// ── Platform-adaptive storage layer ───────────────────────────────────

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return localStorage.getItem(key);
    } catch (err) {
      log.warn('localStorage.getItem failed', { key, error: String(err) });
      return null;
    }
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch (err) {
    log.warn('SecureStore.getItemAsync failed', { key, error: String(err) });
    return null;
  }
}

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      localStorage.setItem(key, value);
    } catch (err) {
      log.error('localStorage.setItem failed', err);
      throw new Error(`Failed to save data for key: ${key}`);
    }
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch (err) {
    // SecureStore has a 2048 byte limit for values
    log.error('SecureStore.setItemAsync failed', { key, size: value.length, error: String(err) });
    throw new Error(`Failed to save data for key: ${key}`);
  }
}

async function removeItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      localStorage.removeItem(key);
    } catch (err) {
      log.warn('localStorage.removeItem failed', { key });
    }
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch (err) {
    log.warn('SecureStore.deleteItemAsync failed', { key });
  }
}

// For large data, use a different approach with fallback
async function getLargeItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return localStorage.getItem(key);
    } catch (err) {
      log.warn('localStorage.getItem (large) failed', { key });
      return null;
    }
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch (err) {
    log.warn('SecureStore.getItemAsync (large) failed', { key });
    return null;
  }
}

async function setLargeItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      localStorage.setItem(key, value);
    } catch (err) {
      log.error('localStorage.setItem (large) failed — storage may be full', err);
      throw new Error('Storage is full. Try clearing some data.');
    }
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch (err) {
    // If value is too large for SecureStore, log and throw
    log.error('SecureStore limit reached', { key, size: value.length });
    throw new Error('Data too large for secure storage');
  }
}

// ── Safe JSON parse helper ────────────────────────────────────────────

function safeJsonParse<T>(json: string | null, fallback: T): T {
  if (!json) return fallback;
  try {
    const parsed = JSON.parse(json);
    return parsed as T;
  } catch (err) {
    log.error('JSON parse failed, returning fallback', { preview: json.slice(0, 100) });
    return fallback;
  }
}

// ── Public storage API ────────────────────────────────────────────────

export const storage = {
  getOnboarded: async (): Promise<boolean> => {
    const val = await getItem(ONBOARDED_KEY);
    return val === 'true';
  },
  setOnboarded: async (value: boolean): Promise<void> => {
    await setItem(ONBOARDED_KEY, value ? 'true' : 'false');
  },
  getProfile: async () => {
    const val = await getItem(PROFILE_KEY);
    return safeJsonParse(val, null);
  },
  setProfile: async (profile: unknown): Promise<void> => {
    await setItem(PROFILE_KEY, JSON.stringify(profile));
  },
  getMessages: async () => {
    const val = await getLargeItem(MESSAGES_KEY);
    return safeJsonParse(val, []);
  },
  setMessages: async (messages: unknown[]): Promise<void> => {
    // Keep only last 100 messages in local storage to prevent storage overflow
    const trimmed = messages.slice(-100);
    try {
      await setLargeItem(MESSAGES_KEY, JSON.stringify(trimmed));
    } catch {
      // If still too large, keep only last 50
      const minimal = messages.slice(-50);
      log.warn('Message storage overflow — trimming to 50 messages');
      await setLargeItem(MESSAGES_KEY, JSON.stringify(minimal));
    }
  },
  getTheme: async (): Promise<string> => {
    const val = await getItem(THEME_KEY);
    return val || 'dark';
  },
  setTheme: async (theme: string): Promise<void> => {
    await setItem(THEME_KEY, theme);
  },
  getCheckins: async () => {
    const val = await getLargeItem(CHECKINS_KEY);
    return safeJsonParse(val, []);
  },
  setCheckins: async (checkins: unknown[]): Promise<void> => {
    // Keep last 365 checkins (1 year)
    const trimmed = checkins.slice(-365);
    await setLargeItem(CHECKINS_KEY, JSON.stringify(trimmed));
  },
  getAchievements: async () => {
    const val = await getItem(ACHIEVEMENTS_KEY);
    return safeJsonParse(val, []);
  },
  setAchievements: async (achievements: unknown[]): Promise<void> => {
    await setItem(ACHIEVEMENTS_KEY, JSON.stringify(achievements));
  },
  clear: async (): Promise<void> => {
    const results = await Promise.allSettled([
      removeItem(ONBOARDED_KEY),
      removeItem(PROFILE_KEY),
      removeItem(MESSAGES_KEY),
      removeItem(THEME_KEY),
      removeItem(CHECKINS_KEY),
      removeItem(ACHIEVEMENTS_KEY),
    ]);
    const failures = results.filter(r => r.status === 'rejected');
    if (failures.length > 0) {
      log.warn('Some storage keys failed to clear', { failureCount: failures.length });
    }
    log.info('Storage cleared');
  },
};
