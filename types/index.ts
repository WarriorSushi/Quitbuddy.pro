export type Habit =
  | 'smoking'
  | 'drinking'
  | 'vaping'
  | 'social_media'
  | 'porn'
  | 'sugar'
  | 'gambling'
  | 'nail_biting'
  | 'caffeine'
  | 'other';

export interface HabitOption {
  value: Habit;
  label: string;
  emoji: string;
  healthMilestones: HealthMilestone[];
  defaultCostPerDay: number;
}

export interface HealthMilestone {
  hours: number;
  title: string;
  description: string;
}

export interface Profile {
  id: string;
  display_name: string | null;
  habit: Habit;
  custom_habit: string | null;
  quit_date: string;
  cost_per_day: number;
  why_quitting: string | null;
  reminder_time: string | null;
  timezone: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  user_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  is_sos: boolean;
  created_at: string;
}

export interface CheckIn {
  id: string;
  user_id: string;
  date: string;
  mood: number;
  urge_level: number;
  urges_resisted: number;
  notes: string | null;
  created_at: string;
}

export interface Achievement {
  id: string;
  user_id: string;
  badge: string;
  unlocked_at: string;
}

export interface StreakInfo {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalHours: number;
  totalMinutes: number;
  moneySaved: number;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  emoji: string;
  requiredDays: number;
}

export type ThemeMode = 'light' | 'dark';

export interface AppState {
  isOnboarded: boolean;
  isAuthenticated: boolean;
  theme: ThemeMode;
  profile: Profile | null;
}
