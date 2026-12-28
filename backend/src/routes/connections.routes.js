import { Router } from 'express';
import { getConnections } from '../services/connections.js';

const router = Router();

// Until application authentication exists, never expose infrastructure diagnostics publicly in production.
router.get('/connections', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (process.env.NODE_ENV !== 'development') {
    return res.status(403).json({ error: 'Detailed connection diagnostics are available only in private development until application authentication is implemented.' });
  }
  try {
    res.json(await getConnections());
  } catch {
    res.status(503).json({ error: 'Connection diagnostics are unavailable.' });
  }
});

export default router;
