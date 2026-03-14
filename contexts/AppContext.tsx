import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Profile, Message, CheckIn, Achievement, ThemeMode } from '@/types';
import { storage } from '@/lib/storage';
import { BADGES } from '@/constants';
import { calculateStreak, calculateMoneySaved } from '@/lib/utils';
import { logger } from '@/lib/logger';
import { clearAllRateLimits } from '@/lib/rateLimit';

const log = logger('AppContext');

interface AppContextType {
  // Auth & Profile
  profile: Profile | null;
  setProfile: (profile: Profile | null) => Promise<void>;
  isOnboarded: boolean;
  setIsOnboarded: (value: boolean) => Promise<void>;
  isLoading: boolean;
  loadError: string | null;

  // Messages
  messages: Message[];
  addMessage: (message: Message) => Promise<void>;
  clearMessages: () => Promise<void>;

  // Check-ins
  checkins: CheckIn[];
  addCheckin: (checkin: CheckIn) => Promise<void>;

  // Achievements
  achievements: Achievement[];
  checkAndUnlockAchievements: () => Promise<Achievement[]>;

  // Theme
  theme: ThemeMode;
  toggleTheme: () => Promise<void>;

  // Streak
  streakDays: number;
  moneySaved: number;

  // Reset
  resetApp: () => Promise<void>;

  // Retry loading
  retryLoad: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [isOnboarded, setIsOnboardedState] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [messages, setMessagesState] = useState<Message[]>([]);
  const [checkins, setCheckinsState] = useState<CheckIn[]>([]);
  const [achievements, setAchievementsState] = useState<Achievement[]>([]);
  const [theme, setThemeState] = useState<ThemeMode>('dark');
  const [streakDays, setStreakDays] = useState(0);
  const [moneySaved, setMoneySaved] = useState(0);

  // Load initial state
  useEffect(() => {
    loadState();
  }, []);

  // Update streak every second
  useEffect(() => {
    if (!profile) return;
    const updateStreak = () => {
      try {
        const streak = calculateStreak(profile.quit_date);
        setStreakDays(streak.days);
        setMoneySaved(calculateMoneySaved(profile.quit_date, profile.cost_per_day));
      } catch (err) {
        log.error('Failed to calculate streak', err);
      }
    };
    updateStreak(); // Immediate update
    const interval = setInterval(updateStreak, 1000);
    return () => clearInterval(interval);
  }, [profile]);

  const loadState = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [onboarded, savedProfile, savedMessages, savedTheme, savedCheckins, savedAchievements] = await Promise.all([
        storage.getOnboarded().catch((err) => {
          log.error('Failed to load onboarded state', err);
          return false;
        }),
        storage.getProfile().catch((err) => {
          log.error('Failed to load profile', err);
          return null;
        }),
        storage.getMessages().catch((err) => {
          log.error('Failed to load messages', err);
          return [];
        }),
        storage.getTheme().catch((err) => {
          log.error('Failed to load theme', err);
          return 'dark';
        }),
        storage.getCheckins().catch((err) => {
          log.error('Failed to load checkins', err);
          return [];
        }),
        storage.getAchievements().catch((err) => {
          log.error('Failed to load achievements', err);
          return [];
        }),
      ]);

      setIsOnboardedState(onboarded);
      setProfileState(savedProfile);
      setMessagesState(savedMessages || []);
      setThemeState((savedTheme as ThemeMode) || 'dark');
      setCheckinsState(savedCheckins || []);
      setAchievementsState(savedAchievements || []);

      if (savedProfile) {
        try {
          const p = savedProfile as Profile;
          const streak = calculateStreak(p.quit_date);
          setStreakDays(streak.days);
          setMoneySaved(calculateMoneySaved(p.quit_date, p.cost_per_day));
        } catch (err) {
          log.error('Failed to calculate initial streak', err);
        }
      }

      log.info('App state loaded successfully');
    } catch (error) {
      log.error('Critical error loading app state', error);
      setLoadError('Failed to load your data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const retryLoad = useCallback(async () => {
    await loadState();
  }, []);

  const setProfile = useCallback(async (newProfile: Profile | null) => {
    setProfileState(newProfile);
    if (newProfile) {
      try {
        await storage.setProfile(newProfile);
        log.debug('Profile saved');
      } catch (err) {
        log.error('Failed to save profile', err);
        throw new Error('Failed to save profile');
      }
    }
  }, []);

  const setIsOnboarded = useCallback(async (value: boolean) => {
    setIsOnboardedState(value);
    try {
      await storage.setOnboarded(value);
    } catch (err) {
      log.error('Failed to save onboarded state', err);
    }
  }, []);

  const addMessage = useCallback(async (message: Message) => {
    setMessagesState(prev => {
      const updated = [...prev, message];
      storage.setMessages(updated).catch((err) => {
        log.error('Failed to persist message', err);
      });
      return updated;
    });
  }, []);

  const clearMessages = useCallback(async () => {
    setMessagesState([]);
    try {
      await storage.setMessages([]);
      log.info('Messages cleared');
    } catch (err) {
      log.error('Failed to clear messages', err);
    }
  }, []);

  const addCheckin = useCallback(async (checkin: CheckIn) => {
    setCheckinsState(prev => {
      const updated = [...prev, checkin];
      storage.setCheckins(updated).catch((err) => {
        log.error('Failed to persist checkin', err);
      });
      return updated;
    });
  }, []);

  const checkAndUnlockAchievements = useCallback(async (): Promise<Achievement[]> => {
    if (!profile) return [];

    try {
      const newAchievements: Achievement[] = [];
      const existingBadges = new Set(achievements.map(a => a.badge));

      for (const badge of BADGES) {
        if (!existingBadges.has(badge.id) && streakDays >= badge.requiredDays) {
          const achievement: Achievement = {
            id: `${badge.id}_${Date.now()}`,
            user_id: profile.id,
            badge: badge.id,
            unlocked_at: new Date().toISOString(),
          };
          newAchievements.push(achievement);
        }
      }

      if (newAchievements.length > 0) {
        const updated = [...achievements, ...newAchievements];
        setAchievementsState(updated);
        await storage.setAchievements(updated);
        log.info('New achievements unlocked', { count: newAchievements.length });
      }

      return newAchievements;
    } catch (err) {
      log.error('Failed to check achievements', err);
      return [];
    }
  }, [profile, achievements, streakDays]);

  const toggleTheme = useCallback(async () => {
    const newTheme: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setThemeState(newTheme);
    try {
      await storage.setTheme(newTheme);
    } catch (err) {
      log.error('Failed to save theme', err);
    }
  }, [theme]);

  const resetApp = useCallback(async () => {
    try {
      await storage.clear();
      clearAllRateLimits();
      setProfileState(null);
      setIsOnboardedState(false);
      setMessagesState([]);
      setCheckinsState([]);
      setAchievementsState([]);
      setThemeState('dark');
      setStreakDays(0);
      setMoneySaved(0);
      log.info('App state reset');
    } catch (err) {
      log.error('Failed to reset app', err);
      throw new Error('Failed to reset app data');
    }
  }, []);

  return (
    <AppContext.Provider
      value={{
        profile,
        setProfile,
        isOnboarded,
        setIsOnboarded,
        isLoading,
        loadError,
        messages,
        addMessage,
        clearMessages,
        checkins,
        addCheckin,
        achievements,
        checkAndUnlockAchievements,
        theme,
        toggleTheme,
        streakDays,
        moneySaved,
        resetApp,
        retryLoad,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextType {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
