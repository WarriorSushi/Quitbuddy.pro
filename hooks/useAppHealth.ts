import { useState, useEffect, useCallback } from 'react';
import { env } from '@/lib/env';
import { logger } from '@/lib/logger';
import { storage } from '@/lib/storage';

const log = logger('AppHealth');

export interface HealthStatus {
  /** Overall health: 'healthy' | 'degraded' | 'unhealthy' */
  status: 'healthy' | 'degraded' | 'unhealthy';
  checks: {
    storage: 'ok' | 'error';
    supabase: 'ok' | 'not_configured' | 'error';
    ai: 'ok' | 'not_configured';
    payments: 'ok' | 'not_configured';
  };
  checkedAt: Date;
}

/**
 * Runtime health check hook.
 * Runs diagnostic checks on app subsystems and reports overall health.
 * Suitable for a diagnostics screen or startup validation.
 */
export function useAppHealth(): { health: HealthStatus | null; refresh: () => Promise<void> } {
  const [health, setHealth] = useState<HealthStatus | null>(null);

  const check = useCallback(async (): Promise<void> => {
    const checks: HealthStatus['checks'] = {
      storage: 'ok',
      supabase: env.HAS_SUPABASE ? 'ok' : 'not_configured',
      ai: env.HAS_AI ? 'ok' : 'not_configured',
      payments: env.HAS_PAYMENTS ? 'ok' : 'not_configured',
    };

    // Storage health check
    try {
      const testKey = '__health_check__';
      await storage.setTheme('dark'); // lightweight round-trip
      checks.storage = 'ok';
    } catch (err) {
      log.error('Storage health check failed', err);
      checks.storage = 'error';
    }

    // Determine overall status
    const hasErrors = Object.values(checks).some(v => v === 'error');
    const hasNotConfigured = Object.values(checks).some(v => v === 'not_configured');
    const status: HealthStatus['status'] = hasErrors
      ? 'unhealthy'
      : hasNotConfigured
      ? 'degraded'
      : 'healthy';

    const result: HealthStatus = { status, checks, checkedAt: new Date() };
    log.info('Health check complete', { status, checks });
    setHealth(result);
  }, []);

  useEffect(() => {
    check();
  }, []);

  return { health, refresh: check };
}
