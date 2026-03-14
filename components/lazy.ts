import { lazy } from 'react';

/**
 * Lazy-loaded heavy components.
 * These are split into separate JS chunks and only loaded when first rendered.
 * Wrap in a Suspense boundary with a fallback skeleton.
 *
 * Usage:
 *   import { LazyConfetti } from '@/components/lazy';
 *   // In JSX:
 *   <Suspense fallback={null}>
 *     <LazyConfetti active={...} />
 *   </Suspense>
 *
 * React Native / Expo Router note:
 * Metro bundler supports code splitting via dynamic import().
 * These are automatically code-split at bundle time.
 */

export const LazyConfetti = lazy(() =>
  import('./Confetti').then(m => ({ default: m.Confetti }))
);

export const LazyMiniBarChart = lazy(() =>
  import('./Charts').then(m => ({ default: m.MiniBarChart }))
);

export const LazyBadgeGrid = lazy(() =>
  import('./BadgeGrid').then(m => ({ default: m.BadgeGrid }))
);

export const LazyStreakCalendar = lazy(() =>
  import('./StreakCalendar').then(m => ({ default: m.StreakCalendar }))
);

export const LazyHealthTimeline = lazy(() =>
  import('./HealthTimeline').then(m => ({ default: m.HealthTimeline }))
);
