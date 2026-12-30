import { Router, raw } from 'express';
import { randomUUID, createHmac, timingSafeEqual } from 'node:crypto';
import { requireAuth } from '../middleware/require-auth.js';
import { readCookie } from '../utils/cookies.js';
import prisma from '../config/prisma.js';
import { createR2Storage } from '../integrations/storage/r2.js';
import { getRoutingPolicy, validateChain } from '../services/ai-routing.js';
import { getMediaQueue } from '../queues/media.queue.js';
import { MAX_FILE, MAX_PROJECT_MEDIA, MAX_SOURCE_DURATION, MAX_DURATION, validMime, validId, assetKey, outputKey, clipKey, zipKey, voiceoverKey, validateDocument, validateSelection } from '../services/studio-document.js';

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
    const item = await db.$transaction(async tx => {
      if (await tx.studioProject.count() >= 10) fail(409, 'Workspace project limit reached (10).');
      return tx.studioProject.create({ data: { id: randomUUID(), owner, document: req.body } });
    }, { isolationLevel: 'Serializable' });
    res.json({ id: item.id });
  }));
  router.get('/:id', wrap(async (req, res) => {
    const item = await project(req);
    const saved = new Set(item.assets.filter(a => a.ready !== false).map(a => a.id));
    const assets = await Promise.all(item.document.assets.map(async a => ({
      ...a, url: saved.has(a.id) ? await storage().createDownloadUrl(assetKey(item.id, a.id)) : null
    })));
    const jobs = await db.studioJob.findMany({ where: { projectId: item.id, kind: { notIn: ['workflow', 'workflow-template'] } }, orderBy: { createdAt: 'desc' }, take: 20 });
    res.json({ ...item.document, assets, jobs });
  }));
  router.post('/:id/media/:assetId/upload', wrap(async (req, res) => {
    const item = await project(req);
    const id = req.params.assetId;
    const { mimeType, sizeBytes } = req.body || {};
    if (!validId(id) || !validMime(mimeType) || !Number.isInteger(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_FILE) fail(400, 'Invalid media or file exceeds 400 MB.');
    const expires = new Date(Date.now() + 15 * 60 * 1000);
    // Reserve bytes before returning an upload URL; serializable transaction prevents quota races.
    const reservation = await db.$transaction(async tx => {
      const rows = await tx.studioAsset.findMany({ where: { projectId: item.id } });
      const existing = rows.find(a => a.id === id);
      if (existing) {
        if (existing.mimeType !== mimeType || existing.sizeBytes !== sizeBytes) fail(409, 'Media ID already reserved for a different file.');
        if (existing.ready) return existing;
        return tx.studioAsset.update({ where: { projectId_id: { projectId: item.id, id } }, data: { uploadExpiresAt: expires } });
      }
      if (rows.length >= 30 || rows.reduce((sum, a) => sum + a.sizeBytes, 0) + sizeBytes > MAX_PROJECT_MEDIA) fail(413, 'Project media limit reached (500 MB).');
      return tx.studioAsset.create({ data: { id, projectId: item.id, mimeType, sizeBytes, ready: false, uploadExpiresAt: expires } });
    }, { isolationLevel: 'Serializable' });
    if (reservation.ready) return res.json({ ready: true });
    const r2 = storage();
    const key = assetKey(item.id, id);
    // A previous PUT may have succeeded even if the browser lost the response.
    const found = await r2.head(key);
    if (found) {
      if (found.ContentLength !== sizeBytes || found.ContentType !== mimeType) fail(409, 'Existing media does not match reservation.');
      await db.studioAsset.update({ where: { projectId_id: { projectId: item.id, id } }, data: { ready: true } });
      return res.json({ ready: true });
    }
    res.json({ url: await r2.createUploadUrl(key, mimeType, sizeBytes) });
  }));
  router.post('/:id/media/:assetId/complete', wrap(async (req, res) => {
    const item = await project(req);
    const asset = item.assets.find(a => a.id === req.params.assetId);
    if (!asset) fail(404, 'Upload reservation not found.');
    const found = await storage().head(assetKey(item.id, asset.id));
    if (!found || found.ContentLength !== asset.sizeBytes || found.ContentType !== asset.mimeType) fail(409, 'Upload not verified. Retry the file.');
    await db.studioAsset.update({ where: { projectId_id: { projectId: item.id, id: asset.id } }, data: { ready: true } });
    res.json({ ok: true });
  }));
  router.put('/:id/media/:assetId', raw({ type: 'application/octet-stream', limit: 50 * 1024 * 1024 }), wrap(async (req, res) => {
    const item = await project(req);
    const id = req.params.assetId;
    const mimeType = req.get('X-Media-Type') || '';
    if (!validId(id) || !/^(video|audio|image)\/[a-zA-Z0-9.+-]+$/.test(mimeType) ||
        mimeType === 'image/svg+xml' || !Buffer.isBuffer(req.body) || !req.body.length) fail(400, 'Unsupported media.');
    const reservation = await db.$transaction(async tx => {
      const rows = await tx.studioAsset.findMany({ where: { projectId: item.id } });
      const existing = rows.find(a => a.id === id);
      if (existing) {
        if (existing.mimeType !== mimeType || existing.sizeBytes !== req.body.length || existing.uploadExpiresAt) fail(409, 'Media ID reserved for another upload.');
        return existing;
      }
      if (rows.length >= 30 || rows.reduce((sum, a) => sum + a.sizeBytes, 0) + req.body.length > MAX_PROJECT_MEDIA) fail(413, 'Project media limit reached (500 MB).');
      return tx.studioAsset.create({ data: { id, projectId: item.id, mimeType, sizeBytes: req.body.length, ready: false } });
    }, { isolationLevel: 'Serializable' });
    if (!reservation.ready) {
      await storage().put(assetKey(item.id, id), req.body, mimeType);
      await db.studioAsset.update({ where: { projectId_id: { projectId: item.id, id } }, data: { ready: true } });
    }
    res.json({ ok: true });
  }));
  router.put('/:id', wrap(async (req, res) => {
    const item = await project(req);
    validateDocument(req.body);
    for (const asset of req.body.assets) {
      if (!item.assets.some(a => a.id === asset.id && a.ready !== false && a.mimeType.startsWith(asset.kind + '/'))) fail(400, 'Upload all project media before saving.');
    }
    await db.studioProject.update({ where: { id: item.id }, data: { document: req.body } });
    res.json({ ok: true });
  }));
  router.post('/:id/jobs', wrap(async (req, res) => {
    const item = await project(req);
    const { kind, clipId, clipIds, resolution, format = 'mp4', sourceId, scanStart, scanEnd, text: voiceoverText, chain, consent, rightsConfirmed, transcribeCaptions } = req.body || {};
    const doc = item.document;
    const duration = validateDocument(doc);
    if (!['render', 'transcription', 'extract', 'scenes', 'voiceover', 'moments', 'ranking-commentary'].includes(kind)) fail(400, 'Unsupported job.');
    if (!['scenes', 'voiceover', 'moments'].includes(kind) && !duration) fail(400, 'Add a video or image before processing.');
    if (kind === 'voiceover' && (typeof voiceoverText !== 'string' || !voiceoverText.trim() || voiceoverText.length > 5000)) fail(400, 'Enter voiceover text between 1 and 5,000 characters.');
    if (['render', 'extract'].includes(kind) && ![720, 1080].includes(resolution)) fail(400, 'Unsupported resolution.');
    if (kind === 'render' && doc.mode === 'Ranking Videos' && doc.design.ratio !== '9:16') {
      fail(400, 'Choose a 9:16 canvas before exporting a vertical Ranking Studio MP4.');
    }
    if (kind === 'transcription' && !doc.clips.some(c => c.id === clipId && doc.assets.find(a => a.id === c.assetId)?.kind === 'video')) fail(400, 'Select a video clip.');
    if (kind === 'extract') {
      validateSelection(doc, clipIds);
      if (!['mp4', 'webm'].includes(format)) fail(400, 'Unsupported export format.');
    } else if (format !== 'mp4') fail(400, 'Only clip exports support WebM.');
    if (['scenes','moments'].includes(kind)) {
      const source = doc.assets.find(a => a.id === sourceId && a.kind === 'video');
      if (!source || !Number.isFinite(scanStart) || !Number.isFinite(scanEnd) || scanStart < 0 ||
          scanEnd > Math.min(source.duration, MAX_SOURCE_DURATION) || scanEnd - scanStart < 1 ||
          scanEnd - scanStart > MAX_DURATION) fail(400, 'Select a valid scan range of up to 10 minutes.');
    }
    let approvedChain = [];
    if (kind === 'moments') {
      if (rightsConfirmed !== true) fail(400, 'Confirm rights to analyze this footage.');
      if (consent === true) {
        approvedChain = validateChain(chain);
        const policy = await getRoutingPolicy(db);
        if (!approvedChain.length || JSON.stringify(approvedChain) !== JSON.stringify(policy.chain)) fail(409, 'Refresh and review the saved AI chain.');
      }
    }
    if (kind === 'ranking-commentary') {
      if (doc.mode !== 'Ranking Videos') fail(400, 'Switch this project to Ranking Videos first.');
      const ranked = doc.clips.filter(clip => !clip.role || clip.role === 'rank');
      if (!ranked.length || ranked.length > 20) fail(400, 'Add between 1 and 20 ranked clips first.');
      if (rightsConfirmed !== true) fail(400, 'Confirm you have permission to process every ranked clip.');
      if (consent !== true) fail(400, 'Explicit consent is required before transcript text is sent to free AI providers.');
      if (ranked.some(clip => !item.assets.some(asset => asset.id === clip.assetId && asset.ready !== false))) {
        fail(409, 'Upload every ranked source to the project before generating commentary.');
      }
      if (ranked.some(clip => {
        const asset = doc.assets.find(item => item.id === clip.assetId);
        return asset?.kind === 'image' && !clip.label?.trim() && !clip.caption?.trim();
      })) fail(400, 'Add a label or caption to each image clip before generating commentary.');
      approvedChain = validateChain(chain);
      const policy = await getRoutingPolicy(db);
      if (!approvedChain.length || JSON.stringify(approvedChain) !== JSON.stringify(policy.chain)) {
        fail(409, 'Refresh and review the saved free AI chain in AI Models → Usage & fallback.');
      }
    }
    const id = randomUUID();
    await db.$transaction(async tx => {
      if (await tx.studioJob.count({ where: { projectId: item.id, state: { in: ['waiting', 'active', 'pausing', 'cancelling'] } } })) fail(409, 'A project job is already running.');
      if (await tx.studioJob.count({ where: { projectId: item.id, kind: { not: 'workflow-template' } } }) >= 20) fail(409, 'Project processing limit reached (20 jobs).');
      await tx.studioJob.create({ data: { id, projectId: item.id, kind } });
    }, { isolationLevel: 'Serializable' });
    try { await queue().add('studio-' + kind, { projectId: item.id, id, doc, clipId, clipIds, resolution, format, sourceId, scanStart, scanEnd, text: voiceoverText, ...(transcribeCaptions === true && kind === 'voiceover' ? { transcribeCaptions: true } : {}), ...(['moments', 'ranking-commentary'].includes(kind) ? { chain: approvedChain } : {}) }, { jobId: id, attempts: 1 }); }
    catch { await db.studioJob.update({ where: { id }, data: { state: 'failed', result: { diagnostic: { stage: 'Queue submission', code: 'QUEUE_UNAVAILABLE', detail: 'Queue unavailable. Check Redis and worker configuration.' } } } }); fail(503, 'Queue unavailable. Try again later.'); }
    res.json({ id });
  }));
  router.post('/:id/jobs/:jobId/retry', wrap(async (req, res) => {
    const item = await project(req);
    const old = await db.studioJob.findFirst({ where: { id: req.params.jobId, projectId: item.id } });
    if (!old || old.kind === 'workflow' || old.state !== 'failed' || old.kind === 'moments' || old.result?.leftovers?.length) fail(409, 'Only failed Studio jobs without leftover outputs can be retried. Start moment analysis again to reconfirm consent.');
    const previous = await queue().getJob(old.id);
    if (!previous || await previous.getState() !== 'failed' || previous.data.projectId !== item.id || previous.name !== 'studio-' + old.kind) fail(409, 'Original job parameters unavailable. Rerun in Studio.');
    if (JSON.stringify(previous.data.doc) !== JSON.stringify(item.document)) fail(409, 'Project changed. Review and rerun in Studio.');
    const id = randomUUID();
    await db.$transaction(async tx => {
      if (await tx.studioJob.count({ where: { projectId: item.id, state: { in: ['waiting','active','pausing','cancelling'] } } })) fail(409, 'A project job is already running.');
      if (await tx.studioJob.count({ where: { projectId: item.id, kind: { not: 'workflow-template' } } }) >= 20) fail(409, 'Project processing limit reached (20 jobs).');
      await tx.studioJob.create({ data: { id, projectId: item.id, kind: old.kind } });
    }, { isolationLevel: 'Serializable' });
    try { await queue().add(previous.name, { ...previous.data, id }, { jobId: id, attempts: 1 }); }
    catch {
      await db.studioJob.update({ where: { id }, data: { state: 'failed', result: { diagnostic: { detail: 'Queue submission unavailable.' } } } });
      fail(503, 'Queue unavailable.');
    }
    res.json({ id });
  }));
  router.get('/:id/jobs/:jobId', wrap(async (req, res) => {
    const item = await project(req);
    let job = await db.studioJob.findFirst({ where: { id: req.params.jobId, projectId: item.id } });
    if (!job) fail(404, 'Job not found.');
    if (job.kind !== 'workflow' && ['waiting', 'active'].includes(job.state)) {
      try {
        const queued = await queue().getJob(job.id);
        if (queued && await queued.getState() === 'failed') {
          job = await db.studioJob.update({ where: { id: job.id }, data: { state: 'failed', result: job.result || { diagnostic: { stage: 'Queue processing', code: 'QUEUE_FAILED', detail: 'Job failed before worker diagnostics were saved. Check worker terminal.' } } } });
        }
      } catch { /* Durable status remains available if Redis is temporarily down. */ }
    }
    const downloads = job.kind === 'extract' && job.state === 'completed' ? await Promise.all((job.result?.files || []).map(async file => ({
      ...file, url: await storage().createDownloadUrl(clipKey(item.id, job.id, file.id, file.format), 'clip-' + file.id + (file.format === 'webm' ? '.webm' : '.mp4'))
    }))) : [];
    const zipUrl = downloads.length > 1 && job.result?.zipSize ? await storage().createDownloadUrl(zipKey(item.id, job.id), 'momentgrid-clips.zip') : null;
    res.json({ ...job, downloads, zipUrl, downloadUrl: job.kind === 'render' && job.state === 'completed' ? await storage().createDownloadUrl(outputKey(item.id, job.id), 'momentgrid-' + job.id + '.mp4') : null });
  }));
  router.get('/:id/jobs/:jobId/download', async (req, res) => {
    try {
      const item = await project(req);
      const job = await db.studioJob.findFirst({ where: { id: req.params.jobId, projectId: item.id } });
      if (!job || job.kind !== 'voiceover' || job.state !== 'completed') fail(404, 'Generated voiceover not found.');
      const object = await storage().get(voiceoverKey(item.id, job.id));
      if (!object?.Body) fail(404, 'Generated voiceover file not found.');
      res.set('Content-Type', 'audio/wav');
      res.set('Content-Disposition', 'attachment; filename="momentgrid-voiceover.wav"');
      if (object.ContentLength) res.set('Content-Length', String(object.ContentLength));
      object.Body.on('error', () => res.destroy());
      object.Body.pipe(res);
    } catch (error) {
      if (res.headersSent) return res.destroy();
      res.status(error.status || 503).json({ error: error.status ? error.message : 'Voiceover download is unavailable.' });
    }
  });
  router.delete('/:id/jobs/:jobId', wrap(async (req, res) => {
    const item = await project(req);
    const record = await db.studioJob.findFirst({ where: { id: req.params.jobId, projectId: item.id } });
    if (!record || record.kind === 'workflow' || record.state !== 'waiting') fail(409, 'Only waiting jobs can be cancelled.');
    const queued = await queue().getJob(record.id);
    if (!queued || await queued.getState() !== 'waiting') fail(409, 'Job is no longer waiting.');
    try { await queued.remove(); } catch { fail(409, 'Job has already started.'); }
    await db.studioJob.update({ where: { id: record.id }, data: { state: 'cancelled' } });
    res.json({ ok: true });
  }));
  router.delete('/:id', wrap(async (req, res) => {
    const item = await project(req);
    const jobs = await db.studioJob.findMany({ where: { projectId: item.id } });
    if (jobs.some(j => ['waiting', 'active', 'pausing', 'cancelling'].includes(j.state))) fail(409, 'Wait for processing to finish before deleting.');
    if (item.assets.some(a => a.uploadExpiresAt && new Date(a.uploadExpiresAt).getTime() > Date.now())) fail(409, 'Wait for outstanding upload links to expire before deleting.');
    if (item.assets.length || jobs.some(j => ['render', 'extract', 'voiceover', 'workflow'].includes(j.kind))) {
      const r2 = storage();
      for (const a of item.assets) await r2.remove(assetKey(item.id, a.id));
      for (const j of jobs.filter(j => ['render','workflow'].includes(j.kind))) await r2.remove(outputKey(item.id, j.id));
      for (const j of jobs.filter(j => j.kind === 'voiceover')) await r2.remove(voiceoverKey(item.id, j.id));
      for (const j of jobs) for (const key of j.result?.leftovers || []) await r2.remove(key);
      for (const j of jobs.filter(j => j.kind === 'extract')) {
        for (const file of j.result?.files || []) await r2.remove(clipKey(item.id, j.id, file.id, file.format));
        if (j.result?.zipSize) await r2.remove(zipKey(item.id, j.id));
      }
    }
    await db.studioProject.delete({ where: { id: item.id } });
    res.json({ ok: true });
  }));
  return router;
}
