import { Router } from 'express';
import { createHmac, timingSafeEqual } from 'node:crypto';
import prisma from '../config/prisma.js';
import { requireAuth } from '../middleware/require-auth.js';
import { readCookie } from '../utils/cookies.js';
import { createR2Storage } from '../integrations/storage/r2.js';
import { assetKey, voiceoverKey, validId } from '../services/studio-document.js';
import { findStockSources } from '../services/stock-sources.js';
import { findFactSources } from '../services/fact-sources.js';
import { channelPerformance } from '../services/channel-performance.js';
import { exportFiles } from '../services/publishing.js';

const owner = req => req.user.email.toLowerCase();
const token = req => createHmac('sha256', process.env.JWT_SECRET).update('workspace:' + readCookie(req, 'mg_session')).digest('hex');

export function validatePlan(body) {
  const { title, notes = '', script = '', sources = [], dueAt = null, status = 'idea' } = body || {};
  const bounded = (value, max) => typeof value === 'string' && value.length <= max;
  if (!bounded(title, 150) || !title.trim() || !bounded(notes, 4000) || !bounded(script, 10000) ||
      !['idea', 'research', 'production', 'review', 'ready'].includes(status) ||
      !Array.isArray(sources) || sources.length > 10) return null;
  const checked = [];
  for (const source of sources) {
    if (!bounded(source?.url, 1000) || !bounded(source?.evidence, 1000) || !source.evidence.trim() ||
        typeof source.reviewed !== 'boolean') return null;
    try {
      const url = new URL(source.url);
      if (url.protocol !== 'https:' || url.username || url.password) return null;
      checked.push({ url: url.href, evidence: source.evidence.trim(), reviewed: source.reviewed });
    } catch { return null; }
  }
  const date = dueAt ? new Date(dueAt) : null;
  if (date && !Number.isFinite(date.getTime())) return null;
  if (status === 'ready' && checked.some(s => !s.reviewed)) return null;
  return { title: title.trim(), notes, script, sources: checked, dueAt: date, status };
}

export function createWorkspaceRouter(db = prisma, storage = createR2Storage) {
  const router = Router();
  router.use(requireAuth, (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.method !== 'GET') {
      const got = Buffer.from(req.get('X-MomentGrid-Workspace') || '');
      const expected = Buffer.from(token(req));
      if (!req.is('application/json') || got.length !== expected.length || !timingSafeEqual(got, expected)) return res.status(403).json({ error: 'Invalid workspace request.' });
    }
    next();
  });
  const wrap = fn => async (req, res) => {
    try { await fn(req, res); }
    catch { res.status(503).json({ error: 'Workspace data unavailable. Check database and storage configuration.' }); }
  };
  const projects = req => db.studioProject.findMany({ where: { owner: owner(req) }, include: { assets: true, jobs: true }, orderBy: { updatedAt: 'desc' }, take: 10 });
  function media(rows) {
    return rows.flatMap(p => [
      ...p.assets.filter(a => a.ready).map(a => ({ id: a.id, projectId: p.id, projectName: p.document.name, label: p.document.assets.find(item => item.id === a.id)?.name || 'Source file', license:p.document.assets.find(item=>item.id===a.id)?.license,sourceNote:p.document.assets.find(item=>item.id===a.id)?.sourceNote, kind: a.mimeType, size: a.sizeBytes, key: assetKey(p.id, a.id), jobId: '' })),
      ...p.jobs.flatMap(j => exportFiles(j).map(f => ({ ...f, projectName: p.document.name, kind: 'video/' + f.format }))),
      ...p.jobs.filter(j => j.kind === 'voiceover' && j.state === 'completed').map(j => ({ id: j.id, jobId: j.id, projectId: p.id, projectName: p.document.name, label: 'Generated voiceover', kind: 'audio/wav', size: j.result?.size || null, key: voiceoverKey(p.id, j.id) }))
    ]);
  }
  router.get('/media', wrap(async (req, res) => {
    res.json({ items: media(await projects(req)).map(({ key, ...item }) => item) });
  }));
  let lastStockSearch = 0;
  router.post('/stock',wrap(async(req,res)=>{
    if(Date.now()-lastStockSearch<3000)return res.status(429).json({error:'Wait before searching again.'});
    lastStockSearch=Date.now();
    res.json({items:await findStockSources(req.body?.query)});
  }));
  router.get('/media/:projectId/:id', wrap(async (req, res) => {
    if (![req.params.projectId, req.params.id].every(validId)) return res.status(400).json({ error: 'Invalid media ID.' });
    const item = media(await projects(req)).find(a => a.projectId === req.params.projectId && a.id === req.params.id && a.jobId === (req.query.jobId || ''));
    if (!item) return res.status(404).json({ error: 'Media not found.' });
    res.json({ url: await storage().createDownloadUrl(item.key) });
  }));
  router.get('/jobs', wrap(async (req, res) => {
    const rows = await projects(req);
    const studio = rows.flatMap(p => p.jobs.filter(j => !['workflow-template','design-preset','daily-production','project-version'].includes(j.kind)).map(j => ({ id: j.id, projectId: p.id, label: p.document.name, groupId: (p.document.groups || []).some(group=>group.id===j.groupId) ? j.groupId : null, groupName: (p.document.groups || []).find(group=>group.id===j.groupId)?.document.name || null, kind: j.kind, status: j.state, progress: j.progress, createdAt: j.createdAt, error: j.result?.diagnostic?.detail || null })));
    const publishing = await db.publishingJob.findMany({ where: { owner: owner(req) }, select: { id: true, title: true, status: true, analysisState: true, createdAt: true }, take: 100, orderBy: { createdAt: 'desc' } });
    const research = await db.researchRun.findMany({ where: { owner: owner(req) }, select: { id: true, topic: true, status: true, createdAt: true, error: true }, take: 30, orderBy: { createdAt: 'desc' } });
    res.json({ studio, publishing, research });
  }));
  let analyticsBusy = false;
  let analyticsLast = 0;
  router.get('/analytics', wrap(async (req, res) => {
    if (analyticsBusy || Date.now() - analyticsLast < 10000) return res.status(429).json({ error: 'Wait 10 seconds between channel checks.' });
    analyticsBusy = true; analyticsLast = Date.now();
    try {
      const connection = await db.youtubeConnection.findUnique({ where: { id: 'owner' } });
      res.json({ channel: await channelPerformance(connection) });
    } finally { analyticsBusy = false; }
  }));
  let sourceBusy = false;
  let sourceLast = 0;
  router.post('/sources', async (req, res) => {
    if (sourceBusy || Date.now() - sourceLast < 3000) return res.status(429).json({ error: 'Wait before searching sources again.' });
    sourceBusy = true; sourceLast = Date.now();
    try { res.json({ items: await findFactSources(req.body?.query) }); }
    catch (error) { res.status(error.status || 502).json({ error: error.status === 400 ? error.message : 'Source lookup unavailable.' }); }
    finally { sourceBusy = false; }
  });
  router.get('/plans', wrap(async (req, res) => {
    const items = await db.contentPlan.findMany({ where: { owner: owner(req) }, orderBy: { updatedAt: 'desc' }, take: 100 });
    res.json({ items, csrfToken: token(req) });
  }));
  router.post('/plans', wrap(async (req, res) => {
    const data = validatePlan(req.body);
    if (!data) return res.status(400).json({ error: 'Invalid plan, evidence or review status.' });
    const item = await db.$transaction(async tx => {
      if (await tx.contentPlan.count({ where: { owner: owner(req) } }) >= 100) return null;
      return tx.contentPlan.create({ data: { ...data, owner: owner(req) } });
    }, { isolationLevel: 'Serializable' });
    if (!item) return res.status(409).json({ error: 'Plan limit reached (100).' });
    res.json(item);
  }));
  router.put('/plans/:id', wrap(async (req, res) => {
    const data = validatePlan(req.body);
    if (!data) return res.status(400).json({ error: 'Invalid plan, evidence or review status.' });
    const result = await db.contentPlan.updateMany({ where: { id: req.params.id, owner: owner(req) }, data });
    if (!result.count) return res.status(404).json({ error: 'Plan not found.' });
    res.json({ ok: true });
  }));
  router.delete('/plans/:id', wrap(async (req, res) => {
    const result = await db.contentPlan.deleteMany({ where: { id: req.params.id, owner: owner(req) } });
    if (!result.count) return res.status(404).json({ error: 'Plan not found.' });
    res.json({ ok: true });
  }));
  return router;
}
