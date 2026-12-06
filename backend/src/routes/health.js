import { Router } from 'express';
import { checkDatabase } from '../db/prisma.js';

export function healthRoutes({ manager }) {
  const router = Router();
  // Koyeb health check: must be cheap and must not depend on Neon waking up.
  router.get('/healthz', (req, res) => res.status(200).json({ status: 'ok' }));

  router.get('/api/health', async (req, res) => {
    let database = 'ok';
    try {
      await checkDatabase();
    } catch {
      database = 'unavailable';
    }
    res.status(database === 'ok' ? 200 : 503).json({
      status: database === 'ok' ? 'ok' : 'degraded',
      database,
      uptime: Math.round(process.uptime()),
      ...manager.stats(),
    });
  });
  return router;
}
