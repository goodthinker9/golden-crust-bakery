import { Router } from 'express';
import { supabase } from '../lib/supabase';

const router = Router();

/** Liveness: the process is up. Deliberately does not touch the database. */
router.get('/', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * Readiness: the API can serve traffic, which means Supabase is reachable.
 * A free-tier project that has paused returns 503 here, letting uptime checks
 * and the keep-alive workflow see the difference from a dead process.
 */
router.get('/ready', async (_req, res) => {
  const started = Date.now();

  const { error } = await supabase
    .from('branches')
    .select('id', { head: true, count: 'exact' })
    .limit(1);

  if (error) {
    res.status(503).json({
      status: 'unavailable',
      checks: { supabase: 'failed' },
      timestamp: new Date().toISOString(),
    });
    return;
  }

  res.json({
    status: 'ok',
    checks: { supabase: 'ok' },
    latencyMs: Date.now() - started,
    timestamp: new Date().toISOString(),
  });
});

export default router;
