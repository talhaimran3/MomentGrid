import { checkPermissions, reviewExport } from '../services/quality-control.js';
import { Router } from 'express';
import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto';
import prisma from '../config/prisma.js';
import { requireAuth } from '../middleware/require-auth.js';
import { readCookie } from '../utils/cookies.js';
import { createR2Storage } from '../integrations/storage/r2.js';
import { getMediaQueue } from '../queues/media.queue.js';
import { resolveAIEnvironment } from '../services/ai-configuration.js';
import { aiProviders } from '../services/ai.js';
import { MAX_CHAIN_MODELS, taskChain } from '../services/ai-task-routing.js';
import { sameAIChain } from '../services/ai-chain-match.js';
import { getRoutingPolicy, validateChain } from '../services/ai-routing.js';
import { validId } from '../services/studio-document.js';
import { exportFiles, thumbnailFiles, validateMetadata, fail } from '../services/publishing.js';

export function createPublishingRouter(db = prisma, storage = createR2Storage, queue = getMediaQueue) {
  const router = Router();
  const token = req => createHmac('sha256', process.env.JWT_SECRET).update('publishing:' + readCookie(req, 'mg_session')).digest('hex');
  const owner = req => req.user.email.toLowerCase();
  router.use(requireAuth, (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.method !== 'GET') {
      const got = Buffer.from(req.get('X-MomentGrid-Publishing') || '');
      const expected = Buffer.from(token(req));
      if (!req.is('application/json') || got.length !== expected.length || !timingSafeEqual(got, expected)) return res.status(403).json({ error: 'Invalid publishing request.' });
    }
    next();
  });
  const wrap = fn => async (req, res) => {
    try { await fn(req, res); }
    catch (error) { res.status(error.status || 503).json({ error: error.status ? error.message : 'Publishing service unavailable. Check database, R2 and worker configuration.' }); }
  };
  async function draft(req) {
    const job = await db.publishingJob.findFirst({ where: { id: req.params.id, owner: owner(req) }, include: { mediaAsset: true } });
    if (!job) fail(404, 'Publishing draft not found.');
    return job;
  }
  function publicJob(job) {
    const { mediaAsset, thumbnailKey, analysisQueueId, ...fields } = job;
    return { ...fields, thumbnailId: thumbnailKey?.split('/').at(-1)?.replace(/^media-/, '') || '', file: { name: mediaAsset.originalFileName, size: Number(mediaAsset.sizeBytes), sourceReference: mediaAsset.sourceReference } };
  }
  async function reconcile(job) {
    const isAnalysis = ['queued', 'running'].includes(job.analysisState);
    if (!isAnalysis && !['QUEUED', 'UPLOADING'].includes(job.status)) return job;
    try {
      const queued = await queue().getJob(isAnalysis ? job.analysisQueueId : 'publish-' + job.id);
      const state = queued && await queued.getState();
      const missingTooLong = !queued && Date.now() - new Date(job.updatedAt).getTime() > 120000;
      if (state === 'failed' || state === 'completed' || missingTooLong) {
        const data = isAnalysis
          ? { analysisState: 'failed', analysisError: 'Analysis worker stopped or queue job is missing. Try again.' }
          : { status: 'FAILED', errorMessage: 'Upload worker stopped or queue job is missing. Check YouTube Studio before another upload.' };
        const where = isAnalysis ? { id: job.id, analysisState: job.analysisState, analysisQueueId: job.analysisQueueId } : { id: job.id, status: job.status };
        const changed = await db.publishingJob.updateMany({ where, data });
        if (changed.count) return { ...job, ...data };
      }
    } catch { /* Preserve durable state when Redis is offline. */ }
    return job;
  }
  async function projectList(req) {
    return db.studioProject.findMany({ where: { owner: owner(req) }, include: { assets: true, jobs: { where: { state: 'completed', kind: { in: ['render', 'extract', 'workflow'] } } } } });
  }
  async function source(req, data) {
    if (!data || ![data.projectId, data.jobId, data.fileId].every(validId)) fail(400, 'Select a completed export.');
    const project = await db.studioProject.findFirst({ where: { id: data.projectId, owner: owner(req) }, include: { assets: true, jobs: { where: { id: data.jobId } } } });
    const file = project?.jobs.flatMap(exportFiles).find(f => f.id === data.fileId);
    if (!file) fail(404, 'Completed export not found.');
    return { project, file };
  }
  router.get('/', wrap(async (req, res) => {
    const projects = await projectList(req);
    const files = projects.flatMap(p => p.jobs.flatMap(exportFiles).map(({ key, ...file }) => ({ ...file, projectName: p.document.name, thumbnails: thumbnailFiles(p).map(({ key, ...item }) => item) })));
    const jobs = await db.publishingJob.findMany({ where: { owner: owner(req) }, include: { mediaAsset: true, receipt:true }, orderBy: { createdAt: 'desc' }, take: 100 });
    const channel = await db.youtubeConnection.findUnique({ where: { id: 'owner' }, select: { channelId: true, channelTitle: true, googleEmail: true } });
    const uploadedCount = await db.publishingJob.count({ where: { owner: owner(req), status: 'PUBLISHED' } });
    const today = new Date(); today.setUTCHours(0, 0, 0, 0);
    const attemptsToday = await db.publishingJob.count({ where: { owner: owner(req), lastAttemptAt: { gte: today } } });
    res.json({ csrfToken: token(req), files, jobs: (await Promise.all(jobs.map(reconcile))).map(publicJob), channel, attemptsToday, uploadedCount });
  }));
  router.post('/drafts', wrap(async (req, res) => {
    const { project, file } = await source(req, req.body);
    const head = await storage().head(file.key);
    if (!head || head.ContentLength !== file.size) fail(409, 'Export is missing or changed. Render it again.');
    const mediaAsset = await db.mediaAsset.upsert({ where: { storageKey: file.key }, update: {}, create: {
      storageKey: file.key, sourceReference: project.id + '/' + file.jobId + '/' + file.id,
      sourceType: 'GENERATED', status: 'READY', originalFileName: project.document.name + ' - ' + file.label + '.' + file.format, mimeType: 'video/' + file.format, sizeBytes: BigInt(file.size)
    } });
    if (mediaAsset.status !== 'READY' || mediaAsset.sourceReference !== project.id + '/' + file.jobId + '/' + file.id || Number(mediaAsset.sizeBytes) !== file.size) fail(409, 'Saved media record does not match export.');
    const job = await db.publishingJob.upsert({ where: { owner_mediaAssetId: { owner: owner(req), mediaAssetId: mediaAsset.id } }, update: {}, create: {
      owner: owner(req), mediaAssetId: mediaAsset.id, title: project.document.name.slice(0, 100).replace(/[<>]/g, ''), description: ''
    }, include: { mediaAsset: true } });
    res.json(publicJob(job));
  }));
  router.get('/drafts/:id/preview', wrap(async (req, res) => {
    const job = await draft(req);
    res.json({ url: await storage().createDownloadUrl(job.mediaAsset.storageKey) });
  }));
  router.post('/drafts/:id/analyze', wrap(async (req, res) => {
    const job = await draft(req);
    if (job.status !== 'DRAFT' || ['queued','running'].includes(job.analysisState)) fail(409, 'Draft is not available for analysis.');
    const { provider, model, context = '', consent, fallbackChain } = req.body;
    if (consent !== true || typeof context !== 'string' || context.length > 2000 || typeof model !== 'string' || model.length > 200) fail(400, 'Choose a configured free model and confirm transcript sharing.');
    let chain;
    const primary = validateChain([{ provider, model }])[0];
    if (fallbackChain !== undefined) {
      const approved = validateChain(fallbackChain);
      const current = taskChain(await getRoutingPolicy(db), 'publishing');
      if (!sameAIChain(approved, current)) fail(409, 'Fallback chain changed. Refresh and consent to the current models.');
      if (!approved.length) fail(400, 'Choose a nonempty approved fallback chain.');
      const selected = approved.find(item => item.provider === provider && item.model === model);
      if (selected) {
        chain = [selected, ...approved.filter(item => item !== selected)];
      } else {
        if (!aiProviders(await resolveAIEnvironment(process.env, db, provider)).some(p => p.id === provider && p.ready)) fail(400, 'Choose a configured free model.');
        chain = [primary, ...approved.slice(0, MAX_CHAIN_MODELS - 1)];
      }
    } else if (!aiProviders(await resolveAIEnvironment(process.env, db, provider)).some(p => p.id === provider && p.ready)) {
      fail(400, 'Choose a configured free model.');
    }
    const queueId = 'analysis-' + randomUUID();
    const claimed = await db.publishingJob.updateMany({ where: { id: job.id, status: 'DRAFT', analysisState: { notIn: ['queued','running'] } }, data: { analysisState: 'queued', analysisError: null, analysisAttempts: [], analysisQueueId: queueId } });
    if (!claimed.count) fail(409, 'Analysis already queued.');
    try { await queue().add('publishing-analysis', { id: job.id, provider, model, context, ...(chain ? { chain } : {}) }, { jobId: queueId, attempts: 1 }); }
    catch { await db.publishingJob.updateMany({ where: { id: job.id, analysisState: 'queued', analysisQueueId: queueId }, data: { analysisState: 'failed', analysisError: 'Queue unavailable.' } }); fail(503, 'Queue unavailable.'); }
    res.json({ ok: true });
  }));
  for (const action of ['save','approve']) router.post('/drafts/:id/' + action, wrap(async (req, res) => {
    const job = await draft(req);
    if (job.status !== 'DRAFT' || ['queued','running'].includes(job.analysisState)) fail(409, 'Draft is locked.');
    const approving = action === 'approve';
    const metadata = validateMetadata(req.body, Date.now(), approving);
    const projectId = job.mediaAsset.sourceReference?.split('/')[0];
    const project = await db.studioProject.findFirst({ where: { id: projectId, owner: owner(req) }, include: { assets: true } });
    const head = project && await storage().head(job.mediaAsset.storageKey);
    if (!head || head.ContentLength !== Number(job.mediaAsset.sizeBytes)) fail(409, 'Source export no longer exists.');
    const thumbnail = req.body.thumbnailId ? thumbnailFiles(project).find(f => f.id === req.body.thumbnailId) : null;
    if (req.body.thumbnailId && !thumbnail) fail(400, 'Invalid thumbnail.');
    const data = { ...metadata, thumbnailKey: thumbnail?.key || null };
    if (approving) {
      const channel = await db.youtubeConnection.findUnique({ where: { id: 'owner' } });
      if (!channel || channel.channelId !== req.body.channelId || !channel.scopes.split(/\s+/).includes('https://www.googleapis.com/auth/youtube.upload')) fail(409, 'Channel changed or upload permission missing. Reconnect and review.');
      data.channelId = channel.channelId; data.approvedAt = new Date(); data.status = 'QUEUED';
    }
    async function save(tx) {
      if (approving) {
        const { job: render, file, thumbnailId } = await reviewExport(tx, job, data.thumbnailKey);
        if (render.kind === 'workflow' && render.result.approvedETag !== head.ETag) fail(409, 'Export changed. Review a fresh render.');
        const permissions = checkPermissions(file.quality, thumbnailId, req.body.permissions);
        const review = { draftId: job.id, owner: job.owner, channelId: data.channelId,
          approvedAt: data.approvedAt.toISOString(), thumbnailId, permissions };
        const reviews = { ...render.result.reviews, [file.id]: review };
        const saved = await tx.studioJob.updateMany({
          where: { id: render.id, state: 'completed', result: { equals: render.result } },
          data: { result: { ...render.result, reviews } }
        });
        if (!saved.count) fail(409, 'Export changed. Refresh and review again.');
      }
      const changed = await tx.publishingJob.updateMany({ where: { id: job.id, status: 'DRAFT', analysisState: { notIn: ['queued','running'] } }, data });
      if (!changed.count) fail(409, 'Draft is no longer editable.');
    }
    if (approving) await db.$transaction(save);
    else await save(db);
    if (approving) {
      try { await queue().add('publishing-upload', { id: job.id }, { jobId: 'publish-' + job.id, attempts: 1 }); }
      catch { await db.publishingJob.updateMany({ where: { id: job.id, status: 'QUEUED' }, data: { status: 'FAILED', errorMessage: 'Queue submission could not be confirmed. Check worker status before retrying.' } }); fail(503, 'Upload queue unavailable. Check history before retrying.'); }
    }
    res.json({ ok: true });
  }));
  return router;
}
