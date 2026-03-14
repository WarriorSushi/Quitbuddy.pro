import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Debounce a value — only updates after the specified delay has passed
 * without further changes. Useful for search inputs and expensive re-renders.
 */
export function useDebounce<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

/**
 * Debounce a callback — the callback is only invoked after the delay
 * has passed without another call. The returned function is stable (memoized).
 */
export function useDebouncedCallback<T extends (...args: unknown[]) => unknown>(
  callback: T,
  delayMs: number
): (...args: Parameters<T>) => void {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  return useCallback(
    (...args: Parameters<T>) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        callbackRef.current(...args);
      }, delayMs);
    },
    [delayMs]
  );
}

/**
 * Throttle a callback — the callback fires at most once per interval,
 * regardless of how many times it's called. Good for scroll/resize handlers.
 */
export function useThrottle<T extends (...args: unknown[]) => unknown>(
  callback: T,
  intervalMs: number
): (...args: Parameters<T>) => void {
  const lastCallRef = useRef(0);
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  return useCallback(
    (...args: Parameters<T>) => {
      const now = Date.now();
      if (now - lastCallRef.current >= intervalMs) {
        lastCallRef.current = now;
        callbackRef.current(...args);
      }
    },
    [intervalMs]
  );
}
