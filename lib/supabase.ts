import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { env } from './env';
import { logger } from './logger';

const log = logger('Supabase');

const ExpoSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      try {
        return localStorage.getItem(key);
      } catch (err) {
        log.warn('localStorage.getItem failed for auth', { key });
        return null;
      }
    }
    try {
      return await SecureStore.getItemAsync(key);
    } catch (err) {
      log.warn('SecureStore.getItemAsync failed for auth', { key });
      return null;
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      try {
        localStorage.setItem(key, value);
      } catch (err) {
        log.error('localStorage.setItem failed for auth', err);
      }
      return;
    }
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (err) {
      log.error('SecureStore.setItemAsync failed for auth', err);
    }
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      try {
        localStorage.removeItem(key);
      } catch (err) {
        log.warn('localStorage.removeItem failed for auth', { key });
      }
      return;
    }
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (err) {
      log.warn('SecureStore.deleteItemAsync failed for auth', { key });
    }
  },
};

export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
  log.warn('Supabase not fully configured — cloud features will be unavailable');
}
