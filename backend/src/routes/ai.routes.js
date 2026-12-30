import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto';
import { readCookie } from '../utils/cookies.js';
import { Router } from 'express';
import { requireAuth } from '../middleware/require-auth.js';
import { getAIProviderDirectory, accessLabels, checkedOn } from '../services/ai-directory.js';
import { getAIConfiguration, updateAIConfiguration, resolveAIEnvironment } from '../services/ai-configuration.js';
import { aiProviders, aiTasks, createAIService } from '../services/ai.js';
import prisma from '../config/prisma.js';
import { getAIUsage, getRoutingPolicy, saveRoutingPolicy, runTextTask, validateChain } from '../services/ai-routing.js';
import { searchVideos } from '../services/research.js';
import { getMediaQueue } from '../queues/media.queue.js';

export function createAIRouter(env = process.env, service, db) {
  const router = Router();
  service ||= createAIService(env, fetch, db);
  const store = db || prisma;
  let searching = false;
  let lastSearch = 0;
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
  function validCsrf(req) {
    const received = Buffer.from(req.get('X-MomentGrid-AI') || '');
    const expected = Buffer.from(csrfToken(req));
    return req.is('application/json') && received.length === expected.length && timingSafeEqual(received, expected);
  }
  function safeError(res, error) {
    return res.status(error.status || 503).json({ error: error.status ? error.message : 'AI configuration unavailable.' });
  }
  router.get('/providers', async (req, res) => {
    try {
      const providers = aiProviders(await resolveAIEnvironment(env, db));
      res.json({ providers, directory: getAIProviderDirectory(providers), accessLabels, checkedOn, tasks: aiTasks, csrfToken: csrfToken(req) });
    } catch (error) { safeError(res, error); }
  });
  router.get('/configuration', async (req, res) => {
    try { res.json({ ...await getAIConfiguration(env, db), csrfToken: csrfToken(req) }); }
    catch (error) { safeError(res, error); }
  });
  router.post('/configuration/:provider', async (req, res) => {
    if (!validCsrf(req)) return res.status(403).json({ error: 'Invalid AI configuration request.' });
    try { res.json({ ...await updateAIConfiguration(req.params.provider, req.body, env, db), csrfToken: csrfToken(req) }); }
    catch (error) { safeError(res, error); }
  });
  router.get('/models', async (req, res) => {
    try {
      res.json({ models: await service.listModels(req.query.provider, req.query.kind || 'text') });
    } catch (error) {
      res.status(error.status || 502).json({ error: error.status ? error.message : 'Model catalog unavailable.' });
    }
  });
  router.get('/usage', async (req, res) => {
    try {
      const usage = await getAIUsage(store);
      if (req.query.refreshProviders === '1' && typeof service.getQuotaSnapshot === 'function') {
        try {
          const snapshot = await service.getQuotaSnapshot('openrouter');
          usage.liveQuotaSnapshots = snapshot ? [snapshot] : [];
        } catch (error) {
          // Usage history must remain available when an optional provider is offline.
          usage.quotaRefreshWarnings = ['OpenRouter live quota could not be refreshed. Check its free-only connection.'];
        }
      }
      res.json(usage);
    } catch { res.status(503).json({ error: 'Usage tracking unavailable. Apply the AI routing database migration and check PostgreSQL.' }); }
  });
  router.post('/routing', async (req, res) => {
    if (!validCsrf(req)) return res.status(403).json({ error: 'Invalid AI routing request.' });
    try { res.json(await saveRoutingPolicy(req.body, store)); }
    catch (error) { safeError(res, error); }
  });
  router.post('/research/search', async (req, res) => {
    if (!validCsrf(req)) return res.status(403).json({ error: 'Invalid research request.' });
    if (searching || Date.now() - lastSearch < 3000) return res.status(429).json({ error: 'Wait before searching again.' });
    searching = true; lastSearch = Date.now();
    try { res.json(await searchVideos(req.body, store)); }
    catch (error) {
      res.status(error.status || 502).json({ error: error.status === 400 || error.status === 409 ? error.message : 'YouTube search unavailable. Check the connection and API quota.' });
    } finally { searching = false; }
  });
  router.post('/research/runs', async (req, res) => {
    if (!validCsrf(req)) return res.status(403).json({ error: 'Invalid research request.' });
    const { topic, notes = '', chain, consent, mode = 'strategy' } = req.body || {};
    if (!['strategy','facts','optimization','planner'].includes(mode) || consent !== true || typeof topic !== 'string' || !topic.trim() || topic.length > 150 ||
      typeof notes !== 'string' || notes.length > 2500) return res.status(400).json({ error: 'Enter a topic and confirm sharing your notes with the approved chain.' });
    try {
      const entries = validateChain(chain);
      const policy = await getRoutingPolicy(store);
      if (!entries.length || JSON.stringify(entries) !== JSON.stringify(policy.chain)) return res.status(409).json({ error: 'Refresh the saved fallback chain and review the approved models.' });
      const owner = req.user.email.toLowerCase();
      const active = await store.researchRun.findFirst({ where: { owner, status: { in: ['queued', 'running'] } } });
      if (active) return res.status(409).json({ error: 'A research analysis is already queued or running. Check its status.' });
      const id = randomUUID();
      await store.researchRun.create({ data: { id, owner, topic: topic.trim(), status: 'queued' } });
      try {
        await getMediaQueue().add('research-analysis', { id, topic: topic.trim(), notes, chain: entries, mode }, { jobId: 'research-' + id, attempts: 1, removeOnComplete: true, removeOnFail: true });
      } catch {
        await store.researchRun.updateMany({ where: { id }, data: { status: 'failed', error: 'Research queue unavailable.' } });
        return res.status(503).json({ error: 'Research queue unavailable. Check Redis and the media worker.' });
      }
      res.status(202).json({ id });
    } catch (error) { safeError(res, error); }
  });
  router.get('/research/runs', async (req, res) => {
    try {
      const runs = await store.researchRun.findMany({ where: { owner: req.user.email.toLowerCase() }, orderBy: { createdAt: 'desc' }, take: 15 });
      for (const run of runs) {
        if (!['queued', 'running'].includes(run.status) || Date.now() - new Date(run.updatedAt).getTime() < 120000) continue;
        try {
          const job = await getMediaQueue().getJob('research-' + run.id);
          if (!job || ['failed', 'completed'].includes(await job.getState())) {
            const data = { status: 'failed', error: 'Research worker stopped or job is missing. Try again.' };
            const changed = await store.researchRun.updateMany({ where: { id: run.id, status: run.status }, data });
            if (changed.count) Object.assign(run, data);
          }
        } catch { /* Preserve durable state if Redis is offline. */ }
      }
      res.json({ runs });
    } catch (error) { safeError(res, error); }
  });
  router.get('/research/runs/:id', async (req, res) => {
    try {
      const run = await store.researchRun.findFirst({ where: { id: req.params.id, owner: req.user.email.toLowerCase() } });
      if (!run) return res.status(404).json({ error: 'Research run not found.' });
      const attempts = await store.aiUsageEvent.findMany({ where: { runId: run.id }, orderBy: { createdAt: 'asc' } });
      res.json({ ...run, attempts });
    } catch (error) { safeError(res, error); }
  });
  router.post('/test', async (req, res) => {
    // Session-bound proof works even when the Codespaces proxy rewrites Origin.
    if (!validCsrf(req)) {
      return res.status(403).json({ error: 'Invalid AI test request.' });
    }
    const { provider, model } = req.body || {};
    if (provider === 'openai') {
      return res.status(409).json({ error: 'Direct OpenAI API is disabled in MomentGrid free-only mode.' });
    }
    if (testing || Date.now() - lastTest < 10000) {
      return res.status(429).json({ error: 'Wait 10 seconds between model tests.' });
    }
    testing = true;
    lastTest = Date.now();
    try {
      // Diagnostics test only the selected model, not the fallback chain.
      const prompt = 'Reply with exactly one word: READY';
      let output;
      if ((db?.aiUsageEvent || env.DATABASE_URL) && service.generateTextDetailed) {
        const result = await runTextTask({ chain: [{ provider, model }], task: 'diagnostic', prompt, maxTokens: 256, ai: service, db: store });
        output = result.output;
      } else output = await service.generateText(provider, model, prompt);
      res.json({ provider, model, output: output.slice(0, 500), checkedAt: new Date().toISOString() });
    } catch (error) {
      res.status(error.status || 502).json({ error: error.status ? error.message : 'AI test failed.' });
    } finally {
      testing = false;
    }
  });
  return router;
}
