import { createHmac, timingSafeEqual } from 'node:crypto';
import { readCookie } from '../utils/cookies.js';
import { Router } from 'express';
import { requireAuth } from '../middleware/require-auth.js';
import { getAIProviderDirectory, accessLabels, checkedOn } from '../services/ai-directory.js';
import { aiProviders, aiTasks, createAIService } from '../services/ai.js';

export function createAIRouter(env = process.env, service = createAIService(env)) {
  const router = Router();
  let testing = false;
  let lastTest = 0;
  router.use(requireAuth, (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  function csrfToken(req) {
    return createHmac('sha256', process.env.JWT_SECRET)
      .update('ai-test:' + readCookie(req, 'mg_session')).digest('hex');
  }
  router.get('/providers', (req, res) => {
    const providers = aiProviders(env);
    res.json({ providers, directory: getAIProviderDirectory(providers), accessLabels, checkedOn, tasks: aiTasks, csrfToken: csrfToken(req) });
  });
  router.get('/models', async (req, res) => {
    try {
      res.json({ models: await service.listModels(req.query.provider, req.query.kind || 'text') });
    } catch (error) {
      res.status(error.status || 502).json({ error: error.status ? error.message : 'Model catalog unavailable.' });
    }
  });
  router.post('/test', async (req, res) => {
    // Session-bound proof works even when the Codespaces proxy rewrites Origin.
    const received = Buffer.from(req.get('X-MomentGrid-AI') || '');
    const expected = Buffer.from(csrfToken(req));
    if (!req.is('application/json') || received.length !== expected.length ||
        !timingSafeEqual(received, expected)) {
      return res.status(403).json({ error: 'Invalid AI test request.' });
    }
    const { provider, model } = req.body || {};
    if (testing || Date.now() - lastTest < 10000) {
      return res.status(429).json({ error: 'Wait 10 seconds between model tests.' });
    }
    testing = true;
    lastTest = Date.now();
    try {
      const output = await service.generateText(provider, model, 'Reply with exactly one word: READY');
      res.json({ provider, model, output: output.slice(0, 500), checkedAt: new Date().toISOString() });
    } catch (error) {
      res.status(error.status || 502).json({ error: error.status ? error.message : 'AI test failed.' });
    } finally {
      testing = false;
    }
  });
  return router;
}
