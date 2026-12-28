import { Router } from 'express';
import { requireAuth } from '../middleware/require-auth.js';
import { getConnections } from '../services/connections.js';

const router = Router();

router.get('/connections', requireAuth, async (req, res) => {
  res.set('Cache-Control', 'no-store');

  try {
    res.json(await getConnections());
  } catch {
    res.status(503).json({ error: 'Connection diagnostics are unavailable.' });
  }
});

export default router;
