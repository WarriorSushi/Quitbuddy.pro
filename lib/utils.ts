import { StreakInfo } from '@/types';

const ZERO_STREAK: StreakInfo = {
  days: 0, hours: 0, minutes: 0, seconds: 0, totalHours: 0, totalMinutes: 0, moneySaved: 0,
};

export function calculateStreak(quitDate: string): StreakInfo {
  if (!quitDate) return ZERO_STREAK;

  const quit = new Date(quitDate);
  // Guard against invalid dates
  if (isNaN(quit.getTime())) return ZERO_STREAK;

  const now = new Date();
  const diff = now.getTime() - quit.getTime();

  if (diff < 0) return ZERO_STREAK;

  const totalSeconds = Math.floor(diff / 1000);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const totalHours = Math.floor(totalMinutes / 60);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const minutes = totalMinutes % 60;
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, totalHours, totalMinutes, moneySaved: 0 };
}

export function calculateMoneySaved(quitDate: string, costPerDay: number): number {
  if (!quitDate || isNaN(costPerDay) || costPerDay < 0) return 0;

  const quit = new Date(quitDate);
  if (isNaN(quit.getTime())) return 0;

  const now = new Date();
  const diff = now.getTime() - quit.getTime();
  if (diff < 0) return 0;

  const days = diff / (1000 * 60 * 60 * 24);
  return Math.round(days * costPerDay * 100) / 100;
}

export function formatDuration(days: number): string {
  if (!isFinite(days) || days < 0) return 'Less than a day';
  if (days < 1) return 'Less than a day';
  if (days === 1) return '1 day';
  if (days < 7) return `${days} days`;
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    const remaining = days % 7;
    return remaining > 0 ? `${weeks}w ${remaining}d` : `${weeks} week${weeks > 1 ? 's' : ''}`;
  }
  if (days < 365) {
    const months = Math.floor(days / 30);
    const remaining = days % 30;
    return remaining > 0 ? `${months}mo ${remaining}d` : `${months} month${months > 1 ? 's' : ''}`;
  }
  const years = Math.floor(days / 365);
  const remaining = days % 365;
  const months = Math.floor(remaining / 30);
  if (months > 0) return `${years}y ${months}mo`;
  return `${years} year${years > 1 ? 's' : ''}`;
}

export function formatMoney(amount: number): string {
  if (!isFinite(amount) || amount < 0) return '$0.00';
  return `$${amount.toFixed(2)}`;
}

export function getTimeOfDay(): 'morning' | 'afternoon' | 'evening' | 'night' {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  if (hour < 21) return 'evening';
  return 'night';
}

export function getGreeting(name?: string | null): string {
  const time = getTimeOfDay();
  const greetings = {
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    night: 'Hey there',
  };
  const greeting = greetings[time];
  if (!name) return greeting;
  // Sanitize name for display (shouldn't need it but defense in depth)
  const safeName = String(name).replace(/[<>]/g, '').slice(0, 50);
  return `${greeting}, ${safeName}`;
}

export function getDailyQuoteIndex(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  return Math.max(0, dayOfYear);
}
