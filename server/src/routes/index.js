import { Router } from 'express';
import { getDatabaseStatus } from '../config/db.js';
import authRoutes from './auth.routes.js';
import applicationRoutes from './application.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  const db = getDatabaseStatus();
  res.status(db.state === 'connected' ? 200 : 503).json({
    success: db.state === 'connected',
    data: {
      service: 'applytrack-api',
      status: db.state === 'connected' ? 'healthy' : 'degraded',
      database: db,
      timestamp: new Date().toISOString(),
    },
  });
});

router.use('/auth', authRoutes);
router.use('/applications', applicationRoutes);

export default router;
