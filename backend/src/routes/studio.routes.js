import { Router, raw } from 'express';
import { randomUUID, createHmac, timingSafeEqual } from 'node:crypto';
import { requireAuth } from '../middleware/require-auth.js';
import { readCookie } from '../utils/cookies.js';
import prisma from '../config/prisma.js';
import { createR2Storage } from '../integrations/storage/r2.js';
import { getMediaQueue } from '../queues/media.queue.js';
import { MAX_FILE, validId, assetKey, outputKey, validateDocument } from '../services/studio-document.js';

export function createStudioRouter(db = prisma, storage = createR2Storage, queue = getMediaQueue) {
  const router = Router();
  const token = req => createHmac('sha256', process.env.JWT_SECRET).update('studio:' + readCookie(req, 'mg_session')).digest('hex');
  router.use(requireAuth, (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.method !== 'GET') {
      const received = Buffer.from(req.get('X-MomentGrid-Studio') || '');
      const expected = Buffer.from(token(req));
      if (received.length !== expected.length || !timingSafeEqual(received, expected)) return res.status(403).json({ error: 'Invalid Studio request.' });
    }
    next();
  });
  const wrap = fn => async (req, res) => {
    try { await fn(req, res); }
    catch (error) { res.status(error.status || 503).json({ error: error.status ? error.message : 'Studio storage or worker is unavailable. Check configuration.' }); }
  };
  function fail(status, message) { throw Object.assign(new Error(message), { status }); }
  async function project(req) {
    const item = await db.studioProject.findFirst({ where: { id: req.params.id, owner: req.user.email.toLowerCase() }, include: { assets: true } });
    if (!item) fail(404, 'Project not found.');
    return item;
  }
  router.get('/', wrap(async (req, res) => {
    const projects = await db.studioProject.findMany({ where: { owner: req.user.email.toLowerCase() }, orderBy: { updatedAt: 'desc' }, select: { id: true, document: true, updatedAt: true } });
    res.json({ csrfToken: token(req), projects: projects.map(p => ({ id: p.id, name: p.document.name, updatedAt: p.updatedAt })) });
  }));
  router.post('/', wrap(async (req, res) => {
    validateDocument(req.body);
    if (req.body.assets.length) fail(400, 'Save an empty project before uploading media.');
    const owner = req.user.email.toLowerCase();
    if (await db.studioProject.count() >= 10) fail(409, 'Workspace project limit reached (10).');
    const item = await db.studioProject.create({ data: { id: randomUUID(), owner, document: req.body } });
    res.json({ id: item.id });
  }));
  router.get('/:id', wrap(async (req, res) => {
    const item = await project(req);
    const saved = new Set(item.assets.map(a => a.id));
    const assets = await Promise.all(item.document.assets.map(async a => ({
      ...a, url: saved.has(a.id) ? await storage().createDownloadUrl(assetKey(item.id, a.id)) : null
    })));
    const jobs = await db.studioJob.findMany({ where: { projectId: item.id }, orderBy: { createdAt: 'desc' }, take: 10 });
    res.json({ ...item.document, assets, jobs });
  }));
  router.put('/:id/media/:assetId', raw({ type: 'application/octet-stream', limit: MAX_FILE }), wrap(async (req, res) => {
    const item = await project(req);
    const id = req.params.assetId;
    const mimeType = req.get('X-Media-Type') || '';
    if (!validId(id) || !/^(video|audio|image)\/[a-zA-Z0-9.+-]+$/.test(mimeType) ||
        mimeType === 'image/svg+xml' || !Buffer.isBuffer(req.body) || !req.body.length) fail(400, 'Unsupported media.');
    if (item.assets.some(a => a.id === id)) return res.json({ ok: true });
    if (item.assets.length >= 30 || item.assets.reduce((sum, a) => sum + a.sizeBytes, 0) + req.body.length > 250 * 1024 * 1024) fail(413, 'Project media limit reached (250 MB).');
    await storage().put(assetKey(item.id, id), req.body, mimeType);
    await db.studioAsset.create({ data: { id, projectId: item.id, mimeType, sizeBytes: req.body.length } });
    res.json({ ok: true });
  }));
  router.put('/:id', wrap(async (req, res) => {
    const item = await project(req);
    validateDocument(req.body);
    for (const asset of req.body.assets) {
      if (!item.assets.some(a => a.id === asset.id && a.mimeType.startsWith(asset.kind + '/'))) fail(400, 'Upload all project media before saving.');
    }
    await db.studioProject.update({ where: { id: item.id }, data: { document: req.body } });
    res.json({ ok: true });
  }));
  router.post('/:id/jobs', wrap(async (req, res) => {
    const item = await project(req);
    const { kind, clipId, resolution } = req.body || {};
    const doc = item.document;
    if (!validateDocument(doc)) fail(400, 'Add a video or image before processing.');
    if (!['render', 'transcription'].includes(kind)) fail(400, 'Unsupported job.');
    if (kind === 'render' && ![720, 1080].includes(resolution)) fail(400, 'Unsupported resolution.');
    if (kind === 'transcription' && !doc.clips.some(c => c.id === clipId && doc.assets.find(a => a.id === c.assetId)?.kind === 'video')) fail(400, 'Select a video clip.');
    if (await db.studioJob.count({ where: { projectId: item.id, state: { in: ['waiting', 'active'] } } })) fail(409, 'A project job is already running.');
    if (await db.studioJob.count({ where: { projectId: item.id } }) >= 20) fail(409, 'Project processing limit reached (20 jobs).');
    const id = randomUUID();
    await db.studioJob.create({ data: { id, projectId: item.id, kind } });
    try { await queue().add('studio-' + kind, { projectId: item.id, id, doc, clipId, resolution }, { jobId: id, attempts: 1 }); }
    catch { await db.studioJob.update({ where: { id }, data: { state: 'failed' } }); fail(503, 'Queue unavailable. Try again later.'); }
    res.json({ id });
  }));
  router.get('/:id/jobs/:jobId', wrap(async (req, res) => {
    const item = await project(req);
    let job = await db.studioJob.findFirst({ where: { id: req.params.jobId, projectId: item.id } });
    if (!job) fail(404, 'Job not found.');
    if (['waiting', 'active'].includes(job.state)) {
      try {
        const queued = await queue().getJob(job.id);
        if (queued && await queued.getState() === 'failed') {
          job = await db.studioJob.update({ where: { id: job.id }, data: { state: 'failed' } });
        }
      } catch { /* Durable status remains available if Redis is temporarily down. */ }
    }
    res.json({ ...job, downloadUrl: job.kind === 'render' && job.state === 'completed' ? await storage().createDownloadUrl(outputKey(item.id, job.id), 'momentgrid-' + job.id + '.mp4') : null });
  }));
  router.delete('/:id/jobs/:jobId', wrap(async (req, res) => {
    const item = await project(req);
    const record = await db.studioJob.findFirst({ where: { id: req.params.jobId, projectId: item.id } });
    if (!record || record.state !== 'waiting') fail(409, 'Only waiting jobs can be cancelled.');
    const queued = await queue().getJob(record.id);
    if (!queued || await queued.getState() !== 'waiting') fail(409, 'Job is no longer waiting.');
    try { await queued.remove(); } catch { fail(409, 'Job has already started.'); }
    await db.studioJob.update({ where: { id: record.id }, data: { state: 'cancelled' } });
    res.json({ ok: true });
  }));
  router.delete('/:id', wrap(async (req, res) => {
    const item = await project(req);
    const jobs = await db.studioJob.findMany({ where: { projectId: item.id } });
    if (jobs.some(j => ['waiting', 'active'].includes(j.state))) fail(409, 'Wait for processing to finish before deleting.');
    if (item.assets.length || jobs.some(j => j.kind === 'render')) {
      const r2 = storage();
      for (const a of item.assets) await r2.remove(assetKey(item.id, a.id));
      for (const j of jobs.filter(j => j.kind === 'render')) await r2.remove(outputKey(item.id, j.id));
    }
    await db.studioProject.delete({ where: { id: item.id } });
    res.json({ ok: true });
  }));
  return router;
}
