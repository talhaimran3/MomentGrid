import { randomUUID } from 'node:crypto';
import prisma from '../config/prisma.js';
import { createR2Storage } from '../integrations/storage/r2.js';
import { validateDocument } from './studio-document.js';
import { suggestMoments } from './moments.js';
import { runStudioStage } from './studio-worker.js';
import { checkReport } from './quality-control.js';
import { fail } from './publishing.js';

export const busyStates = ['waiting', 'active', 'pausing', 'cancelling'];
export const taskName = 'automation-run';

export function prepareRun(project, input) {
  const doc = project.document;
  const duration = validateDocument(doc);
  const { mode, resolution, sourceId, start = 0, end } = input;
  if (input.rightsConfirmed !== true) fail(400, 'Confirm source permission before processing.');
  if (![720,1080].includes(resolution)) fail(400, 'Choose 720p or 1080p.');
  const config = { mode, resolution };
  let used;
  if (mode === 'timeline') {
    if (!duration) fail(400, 'Save an edited timeline first.');
    used = [...doc.clips, ...doc.tracks].map(t => t.assetId).filter(Boolean);
  } else if (mode === 'highlight') {
    const asset = doc.assets.find(a => a.id === sourceId && a.kind === 'video');
    if (!asset || !Number.isFinite(start) || !Number.isFinite(end) || start < 0 ||
        end > asset.duration || end - start < 3 || end - start > 600) fail(400, 'Select 3 to 600 seconds of video.');
    Object.assign(config, {sourceId, start, end});
    used = [sourceId];
  } else fail(400, 'Unknown production mode.');
  if (used.some(id => !project.assets.some(a => a.id === id && a.ready))) fail(409, 'Upload the selected sources first.');
  const scheduledAt = input.scheduledAt ? Date.parse(input.scheduledAt) : null;
  if (scheduledAt !== null && (!Number.isFinite(scheduledAt) || scheduledAt <= Date.now())) fail(400, 'Select a future start time.');
  return { config, doc, scheduledAt, ticket: randomUUID(), stage: 'queued', history: [],
    sourceIds: [...new Set(used)], confirmedAt: new Date().toISOString(), attempts: 0 };
}

export function buildHighlight(run) {
  const { start, sourceId } = run.config;
  const { start: from, end } = run.selection;
  const clip = { id: randomUUID(), assetId: sourceId, start: from, end, fit: 'cover' };
  const tracks = [];
  for (const segment of run.transcript.segments) {
    for (const word of segment.words || []) {
      const a = Math.max(from, word.start + start);
      const b = Math.min(end, word.end + start);
      if (!word.text?.trim() || !(b - a >= 0.011)) continue;
      tracks.push({ id: randomUUID(), kind: 'Captions', sourceClipId: clip.id,
        text: word.text.trim().slice(0,180), sourceStart: a, sourceEnd: b, start: a - from, end: b - from });
    }
  }
  const design = { ...run.doc.design, ratio: '9:16', title: '', caption: '' };
  return { ...run.doc, mode: 'AI Clipping', design, clips: [clip], tracks };
}

export async function processAutomation(job, db = prisma, storage = createR2Storage, execute = runStudioStage) {
  const { id, ticket } = job.data;
  const jobs = db.studioJob;
  const row = await jobs.findFirst({ where: { id, kind: 'workflow' } });
  if (!row || row.result.ticket !== ticket || row.state !== 'waiting') return;
  const claimed = await jobs.updateMany({ where: {id, state:'waiting', result:{equals:row.result}}, data:{state:'active'} });
  if (!claimed.count) return;
  const run = structuredClone(row.result);
  run.attempts++;
  const { config, doc } = run;
  const stageJob = data => ({data:{id, projectId:row.projectId, ...data}});
  const lease = {id, result:{path:['ticket'],equals:ticket}};
  async function checkpoint(stage, progress, finish = false) {
    run.stage = stage;
    run.history.push({stage, at:new Date().toISOString(), attempt:run.attempts});
    // Compare and set at each boundary. A delayed or replaced worker cannot commit.
    const data = {result:run, progress};
    if (finish) data.state = 'awaiting_approval';
    const saved = await jobs.updateMany({where:{...lease,state:'active'},data});
    if (saved.count) return true;
    await jobs.updateMany({where:{...lease,state:'pausing'},data:{...data,state:'paused'}});
    await jobs.updateMany({where:{...lease,state:'cancelling'},data:{...data,state:'cancelled'}});
    return false;
  }
  try {
    if (config.mode === 'highlight' && !run.transcript) {
      if (!await checkpoint('analyzing',10)) return;
      const clip = {id: randomUUID(), assetId:config.sourceId, start:config.start, end:config.end};
      const input = {...doc, mode:'AI Clipping', clips:[clip], tracks:[]};
      run.transcript = await execute('transcription',stageJob({doc:input,clipId:clip.id}),db,storage,true);
    }
    if (config.mode === 'highlight' && !run.selection) {
      if (!await checkpoint('selecting',35)) return;
      const choices = suggestMoments(run.transcript.segments,config.start,config.end);
      // Local heuristic, prefer a complete excerpt close to 30 seconds.
      const distance = c => Math.abs(c.end - c.start - 30);
      run.selection = choices.sort((a,b) => distance(a) - distance(b))[0];
      if (!run.selection) fail(400,'No speech highlight found. Choose another range or a saved timeline.');
    }
    if (!run.edited) {
      if (!await checkpoint('editing',45)) return;
      if (config.mode === 'highlight') run.timeline = buildHighlight(run);
      validateDocument(run.timeline || doc);
      run.edited = true;
    }
    if (!run.size) {
      if (!await checkpoint('rendering',55)) return;
      const result = await execute('render',stageJob({doc:run.timeline || doc,resolution:config.resolution}),db,storage,true);
      Object.assign(run,result);
    }
    if (!await checkpoint('validating',95)) return;
    checkReport(run.quality);
    if (!run.etag) fail(409,'Missing storage version. Render a fresh draft.');
    await checkpoint('review',100,true);
  } catch (error) {
    const reason = error.status ? error.message : (error.stage || run.stage) + ' failed. Check the media worker.';
    run.history.push({stage:run.stage, error:reason, at:new Date().toISOString(), attempt:run.attempts});
    if (error.leftovers?.length) {
      run.leftovers = error.leftovers;
      run.size = error.uploadedBytes;
    }
    const transient = ['ETIMEDOUT','ECONNRESET','EAI_AGAIN','SlowDown'].includes(error.code);
    const retry = transient && !run.size && job.attemptsMade < 2;
    let state = 'failed';
    if (retry) state = 'waiting';
    if (['429','QuotaExceeded'].includes(String(error.code))) state = 'awaiting_quota';
    if (['EACCES','ENOENT','AccessDenied'].includes(error.code)) state = 'awaiting_configuration';
    const updated = await jobs.updateMany({where:{...lease,state:'active'},data:{state,result:run}});
    if (!updated.count) {
      await jobs.updateMany({where:{...lease,state:'pausing'},data:{state:'paused',result:run}});
      await jobs.updateMany({where:{...lease,state:'cancelling'},data:{state:'cancelled',result:run}});
    } else if (retry) throw new Error('Temporary media failure');
  }
}
