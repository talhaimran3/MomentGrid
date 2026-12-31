import { Router } from 'express';
import { randomUUID, createHmac, timingSafeEqual } from 'node:crypto';
import prisma from '../config/prisma.js';
import { requireAuth } from '../middleware/require-auth.js';
import { readCookie } from '../utils/cookies.js';
import { getMediaQueue } from '../queues/media.queue.js';
import { reserveWorkspaceStorage, jobStorageAllowance } from '../services/studio-storage.js';
import { createR2Storage } from '../integrations/storage/r2.js';
import { outputKey, validId } from '../services/studio-document.js';
import { prepareRun, busyStates, taskName } from '../services/automation.js';
import { checkReport } from '../services/quality-control.js';
import { fail } from '../services/publishing.js';
import { getRoutingPolicy, validateChain } from '../services/ai-routing.js';
import { taskChain } from '../services/ai-task-routing.js';
import { sameAIChain } from '../services/ai-chain-match.js';
import { searchVideos } from '../services/research.js';
import { saveDiscoverySnapshots, stripExpiredDailyDiscovery } from '../services/discovery.js';

function summary(row) {
  const r = row.result;
  return {id:row.id, projectId:row.projectId, name:r.doc.name, state:row.state, progress:row.progress,
    config:r.config, scheduledAt:r.scheduledAt, stage:r.stage, attempts:r.attempts, createdAt:row.createdAt,
    selection:r.selection, history:r.history, quality:r.quality, retryable:!r.size && !r.leftovers?.length};
}

export function createAutomationRouter(db = prisma, queue = getMediaQueue, storage = createR2Storage) {
  const router = Router();
  const token = req => createHmac('sha256',process.env.JWT_SECRET).update('automation:' + readCookie(req,'mg_session')).digest('hex');
  const wrap = fn => async (req,res) => {
    try { await fn(req,res); }
    catch (e) {
      if (e.code === 'P2034') return res.status(409).json({error:'Concurrent edit. Refresh and try again.'});
      res.status(e.status || 503).json({error:e.status ? e.message : 'Automation unavailable. Check storage, database and queue.'});
    }
  };
  router.use(requireAuth,(req,res,next) => {
    res.set('Cache-Control','no-store');
    req.owner = req.user.email.toLowerCase();
    if (req.method !== 'GET') {
      const received = Buffer.from(req.get('X-MomentGrid-Automation') || '');
      const expected = Buffer.from(token(req));
      if (received.length !== expected.length || !timingSafeEqual(received,expected)) return res.status(403).json({error:'Invalid automation request.'});
    }
    next();
  });
  async function find(req) {
    const row = await db.studioJob.findFirst({where:{id:req.params.id, kind:'workflow',project:{owner:req.owner}}});
    if (!row) fail(404,'Run not found.');
    return row;
  }
  async function enqueue(row) {
    const {ticket,scheduledAt} = row.result;
    try {
      await queue().add(taskName,{id:row.id,ticket},{jobId:ticket,delay:Math.max(0,scheduledAt-Date.now()),
        attempts:3,backoff:{type:'exponential',delay:5000}});
    } catch {
      await db.studioJob.updateMany({where:{id:row.id,state:'waiting',result:{equals:row.result}},data:{state:'failed'}});
      fail(503,'Queue submission failed. Refresh and retry.');
    }
  }
  async function available(tx,projectId) {
    if (await tx.studioJob.count({where:{projectId,state:{in:busyStates}}})) fail(409,'This project already has a pending job.');
  }
  async function confirmChain(input) {
    if (!input.useAI) return;
    const chain=validateChain(input.chain);
    if (!chain.length || !sameAIChain(chain, taskChain(await getRoutingPolicy(db), 'automation'))) fail(409,'Review the current free-model chain before allowing transcript sharing.');
    input.chain=chain;
  }
  async function start(req,res) {
    const input = req.body || {};
    await confirmChain(input);
    if (!validId(input.projectId)) fail(400,'Select a saved project.');
    const row = await db.$transaction(async tx => {
      const project = await tx.studioProject.findFirst({where:{id:input.projectId,owner:req.owner},include:{assets:true}});
      if (!project) fail(404,'Project not found.');
      const result = prepareRun(project,input);
      await available(tx,project.id);
      if (await tx.studioJob.count({where:{projectId:project.id,kind:{notIn:['workflow-template','daily-production','project-version','design-preset']}}}) >= 20) fail(409,'Project processing limit reached.');
      await reserveWorkspaceStorage(tx, jobStorageAllowance('workflow'));
      return tx.studioJob.create({data:{id:randomUUID(),projectId:project.id,kind:'workflow',state:'waiting',result}});
    },{isolationLevel:'Serializable'});
    await enqueue(row);
    res.status(201).json(summary(row));
  }
  router.post('/runs',wrap(start));
  router.post('/schedules',wrap(async (req,res) => {
    if (!req.body?.scheduledAt) fail(400,'Choose a future start time.');
    await start(req,res);
  }));
  async function list(req,res) {
    const rows = await db.studioJob.findMany({where:{kind:'workflow',project:{owner:req.owner}},orderBy:{createdAt:'desc'},take:200});
    const runs = rows.map(summary);
    res.json({csrfToken:token(req),runs:req.path === '/schedules' ? runs.filter(r => r.scheduledAt) : runs});
  }
  router.post('/discover',wrap(async (req,res) => {
    const result = await searchVideos({query:req.body?.query,days:7,order:'relevance'},db);
    await saveDiscoverySnapshots(db, req.owner, result.videos || []);
    res.json(result);
  }));
  router.get('/daily',wrap(async (req,res) => {
    const rows = await db.studioJob.findMany({where:{kind:'daily-production',project:{owner:req.owner}},take:10});
    res.json({schedules:rows.map(row => ({id:row.id,state:row.state,...stripExpiredDailyDiscovery(row.result)}))});
  }));
  router.post('/daily',wrap(async (req,res) => {
    const input = req.body || {};
    if (!validId(input.projectId) || !['ranking','clipping'].includes(input.mode) ||
        ![3,4].includes(input.dailyTarget) || (input.discoverQuery && (typeof input.discoverQuery !== 'string' || input.discoverQuery.length > 150))) {
      fail(400,'Choose a supported daily workflow and target.');
    }
    await confirmChain(input);
    const project = await db.studioProject.findFirst({where:{id:input.projectId,owner:req.owner},include:{assets:true}});
    if (!project) fail(404,'Project not found.');
    const run = prepareRun(project,input);
    const anchor = run.scheduledAt || Date.now();
    const row = await db.$transaction(async tx => {
      if (await tx.studioJob.count({where:{projectId:project.id,kind:'daily-production'}})) fail(409,'This project already has a recurring schedule. Pause or remove it first.');
      return tx.studioJob.create({data:{id:randomUUID(),projectId:project.id,kind:'daily-production',state:'enabled',
        result:{name:project.document.name,config:run.config,target:input.dailyTarget,discoverQuery:input.discoverQuery?.trim() || '',
          anchor,nextAt:anchor,window:0,createdToday:0}}});
    },{isolationLevel:'Serializable'});
    res.status(201).json({id:row.id});
  }));
  router.post('/daily/:id',wrap(async (req,res) => {
    const row = await db.studioJob.findFirst({where:{id:req.params.id,kind:'daily-production',project:{owner:req.owner}}});
    if (!row) fail(404,'Schedule not found.');
    if (req.body?.action === 'remove') {
      await db.studioJob.delete({where:{id:row.id}});
      return res.json({ok:true});
    }
    if (!['pause','resume'].includes(req.body?.action)) fail(400,'Unknown schedule action.');
    await db.studioJob.updateMany({where:{id:row.id,state:row.state,result:{equals:row.result}},
      data:{state:req.body.action === 'pause'?'paused':'enabled'}});
    res.json({ok:true});
  }));
  router.get('/runs',wrap(list));
  router.get('/schedules',wrap(list));
  router.get('/templates',wrap(async (req,res) => {
    const rows = await db.studioJob.findMany({where:{kind:'workflow-template',project:{owner:req.owner}}});
    res.json({templates:rows.map(row => ({id:row.id,projectId:row.projectId,...row.result}))});
  }));
  router.post('/templates',wrap(async (req,res) => {
    const {runId,name} = req.body || {};
    if (!validId(runId) || typeof name !== 'string' || !name.trim() || name.length > 60) fail(400,'Select a run and name your template.');
    const row = await db.studioJob.findFirst({where:{id:runId,kind:'workflow',project:{owner:req.owner}}});
    if (!row) fail(404,'Run not found.');
    const template = await db.$transaction(async tx => {
      if (await tx.studioJob.count({where:{projectId:row.projectId,kind:'workflow-template'}}) >= 10) fail(409,'Ten templates already saved.');
      return tx.studioJob.create({data:{id:randomUUID(),projectId:row.projectId,kind:'workflow-template',
        state:'saved',result:{name:name.trim(),config:row.result.config}}});
    },{isolationLevel:'Serializable'});
    res.status(201).json({id:template.id});
  }));
  router.get('/runs/:id/quality',wrap(async (req,res) => {
    const row = await find(req);
    if (!row.result.quality) fail(409,'Quality report pending.');
    res.json(row.result.quality);
  }));
  router.get('/runs/:id',wrap(async (req,res) => {
    const row = await find(req);
    const data = summary(row);
    if (row.result.etag) data.preview = await storage().createDownloadUrl(outputKey(row.projectId,row.id));
    res.json(data);
  }));
  router.post('/runs/:id/:action',wrap(async (req,res) => {
    const row = await find(req);
    const action = req.params.action;
    const r = row.result;
    let next;
    let result = r;
    if (action === 'pause' && row.state === 'waiting') next = 'paused';
    if (action === 'pause' && row.state === 'active') next = 'pausing';
    if (action === 'cancel' && ['active','pausing'].includes(row.state)) next = 'cancelling';
    if (action === 'cancel' && ['paused','waiting','awaiting_configuration','awaiting_quota','failed'].includes(row.state)) next = 'cancelled';
    if (action === 'reject' && row.state === 'awaiting_approval') next = 'rejected';
    if (action === 'approve' && row.state === 'awaiting_approval') {
      if (req.body?.approval !== true) fail(400,'Review the draft before approving.');
      checkReport(r.quality);
      const head = await storage().head(outputKey(row.projectId,row.id));
      if (!r.etag || head?.ETag !== r.etag || head.ContentLength !== r.size) fail(409,'Export changed. Create a fresh run.');
      next = 'completed';
      result = {...r,stage:'approved',approvedAt:new Date().toISOString(),approvedETag:r.etag};
    }
    if (action === 'resume' && row.state === 'paused') next = 'waiting';
    if (action === 'retry' && ['failed','awaiting_quota','awaiting_configuration'].includes(row.state) && !r.size && !r.leftovers?.length) next = 'waiting';
    if (action === 'recover' && busyStates.includes(row.state)) {
      const queued = await queue().getJob(r.ticket);
      if (queued && !['failed','completed'].includes(await queued.getState())) fail(409,'The queue still has this run.');
      if (!queued && Date.now() - new Date(r.queuedAt || row.createdAt).getTime() < 120000) fail(409,'Allow two minutes for queue submission.');
      next = row.state === 'cancelling' ? 'cancelled' : 'paused';
    }
    if (!next) fail(409,'Action unavailable for this run.');
    if (next === 'waiting') result = {...r,ticket:randomUUID(),queuedAt:new Date().toISOString()};
    await db.$transaction(async tx => {
      if (next === 'waiting') await available(tx,row.projectId);
      const changed = await tx.studioJob.updateMany({where:{id:row.id,state:row.state,result:{equals:r}},data:{state:next,result}});
      if (!changed.count) fail(409,'Run changed. Refresh and try again.');
    },{isolationLevel:'Serializable'});
    if (next === 'waiting') await enqueue({...row,result});
    res.json({state:next});
  }));
  return router;
}
