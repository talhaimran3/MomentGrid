import { randomUUID } from 'node:crypto';
import prisma from '../config/prisma.js';
import { createR2Storage } from '../integrations/storage/r2.js';
import { validateDocument } from './studio-document.js';
import { suggestMoments } from './moments.js';
import { runStudioStage } from './studio-worker.js';
import { checkReport, checkRankingReport } from './quality-control.js';
import { getRoutingPolicy, runTextTask } from './ai-routing.js';
import { taskChain } from './ai-task-routing.js';
import { sameAIChain } from './ai-chain-match.js';
import { buildRankingCommentaryPrompt, parseRankingCommentary } from './ranking-commentary.js';
import { fail } from './publishing.js';

export const busyStates = ['waiting', 'active', 'pausing', 'cancelling'];
export const taskName = 'automation-run';

export function prepareRun(project, input) {
  const doc = project.document;
  const duration = validateDocument(doc);
  const { mode, resolution, sourceId, start = 0, end } = input;
  if (input.rightsConfirmed !== true) fail(400, 'Confirm source permission before processing.');
  if (![480,720,1080].includes(resolution)) fail(400, 'Choose 480p, 720p or 1080p.');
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
  } else if (['clipping','ranking'].includes(mode)) {
    const { ranges, targetSeconds, rankCount, analysis, topic = '', useAI = false, narration = false } = input;
    if (!Array.isArray(ranges) || !ranges.length || ranges.length > 48 ||
        !Number.isInteger(targetSeconds) || targetSeconds < 15 || targetSeconds > 90 ||
        !['speech','scenes'].includes(analysis) || typeof topic !== 'string' || topic.length > 100 ||
        typeof useAI !== 'boolean' || typeof narration !== 'boolean' || (narration && mode !== 'ranking') || (mode === 'ranking' && (!Number.isInteger(rankCount) || rankCount < 2 || rankCount > 10 || targetSeconds < rankCount*3))) {
      fail(400, 'Choose source ranges, analysis type and a short duration.');
    }
    const seen = new Set();
    const normalized = [];
    for (const range of ranges) {
      if (!range || typeof range !== 'object') fail(400,'Invalid source range.');
      const asset = doc.assets.find(a => a.id === range.sourceId && a.kind === 'video');
      if (!asset || !Number.isFinite(range.start) || !Number.isFinite(range.end) ||
          range.start < 0 || range.end > asset.duration || range.end - range.start < 3) fail(400, 'Invalid source range.');
      const key = range.sourceId + ':' + range.start + ':' + range.end;
      if (seen.has(key)) fail(400, 'Remove repeated source ranges.');
      seen.add(key);
      // Persist ten-minute checkpoints, including a final short window if useful.
      for (let start = range.start; start <= range.end - 3; start += 600) {
        normalized.push({sourceId:range.sourceId,start,end:Math.min(start+600,range.end)});
      }
    }
    if (normalized.reduce((sum,r)=>sum+r.end-r.start,0) > 14400) fail(400,'Choose up to four hours of source ranges per run.');
    if (!normalized.length || normalized.length > 48) fail(400, 'Choose at most 48 analysis windows.');
    Object.assign(config,{ranges:normalized,targetSeconds,analysis,topic,useAI,narration,chain:useAI?input.chain:[],
      ...(mode === 'ranking' ? {rankCount} : {})});
    used = normalized.map(r => r.sourceId);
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
  const design = { ...run.doc.design, ratio: '9:16', autoMix: true, title: '', caption: '' };
  return { ...run.doc, mode: 'AI Clipping', design, clips: [clip], tracks };
}

// Keep selection explainable: usable duration and speech/scene boundaries, not a prediction of views.
export function chooseProductionCandidates(candidates, config, excluded = []) {
  const length = config.mode === 'ranking' ? config.targetSeconds / config.rankCount : config.targetSeconds;
  const sorted = candidates.filter(c => c.end - c.start >= 3)
    .map(c => ({...c,end:Math.min(c.end,c.start+length)}))
    .sort((a,b) => Math.abs((a.end-a.start)-length) - Math.abs((b.end-b.start)-length));
  const selections = [];
  for (const item of sorted) {
    const overlaps = other => other.sourceId === item.sourceId && item.start < other.end && item.end > other.start;
    if (excluded.some(overlaps) || selections.some(overlaps)) continue;
    selections.push(item);
    if (selections.length === (config.mode === 'ranking' ? config.rankCount : 1)) break;
  }
  return selections;
}

function buildProductionTimeline(run) {
  const { config, selections, doc } = run;
  const ranking = config.mode === 'ranking';
  const clips = selections.map((item,index) => ({
    id:randomUUID(),assetId:item.sourceId,start:item.start,end:item.end,fit:'cover',
    ...(Number.isFinite(item.cropX) && Number.isFinite(item.cropY) ? {cropX:item.cropX,cropY:item.cropY} : {}),
    ...(ranking ? {rank:selections.length-index,role:'rank',label:(item.text || 'Moment ' + (selections.length-index)).slice(0,60)} : {})
  }));
  const design = {...doc.design,ratio:'9:16',autoMix:true,requireNarration:false,title:config.topic || '',caption:''};
  return {...doc,mode:ranking?'Ranking Videos':'AI Clipping',design,clips,tracks:[]};
}

function addTranscriptWords(timeline, clip, segments) {
  const before = timeline.clips.slice(0,timeline.clips.findIndex(c => c.id === clip.id))
    .reduce((total,c) => total + c.end-c.start,0);
  for (const segment of segments || []) {
    for (const word of segment.words || []) {
      const start = Math.max(clip.start,clip.start+word.start);
      const end = Math.min(clip.end,clip.start+word.end);
      if (!word.text?.trim() || !(end-start >= 0.011) || timeline.tracks.length >= 1000) continue;
      timeline.tracks.push({id:randomUUID(),kind:'Captions',sourceClipId:clip.id,
        sourceStart:start,sourceEnd:end,start:before+start-clip.start,end:before+end-clip.start,text:word.text.trim().slice(0,180)});
    }
  }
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
    if (['clipping','ranking'].includes(config.mode) && !run.selections) {
      run.candidates ||= [];
      run.scanned ||= 0;
      const chain = config.useAI ? config.chain : [];
      if(config.useAI && (!chain?.length || !sameAIChain(chain, taskChain(await getRoutingPolicy(db), 'automation')))) fail(409,'Free AI chain changed. Review and create a new run.');
      const previousRuns = await jobs.findMany({where:{projectId:row.projectId,kind:'workflow',id:{not:id}},select:{result:true}});
      const reusable = previousRuns.map(item=>item.result).find(old=>old?.scanned===config.ranges.length &&
        old.config?.analysis===config.analysis && JSON.stringify(old.config.ranges)===JSON.stringify(config.ranges) &&
        sameAIChain(old.config.chain || [], chain) && Array.isArray(old.candidates));
      if (!run.scanned && reusable) {run.candidates=reusable.candidates;run.scanned=config.ranges.length;}
      while (run.scanned < config.ranges.length) {
        if (!await checkpoint('analyzing source ' + (run.scanned+1),10+Math.floor(25*run.scanned/config.ranges.length))) return;
        const range = config.ranges[run.scanned];
        const result = await execute(config.analysis === 'speech' ? 'moments' : 'scenes',stageJob({
          doc,sourceId:range.sourceId,scanStart:range.start,scanEnd:range.end,chain
        }),db,storage,true);
        const items = result.candidates || result.scenes || [];
        for (const candidate of items.slice(0,100)) {
          if (run.candidates.length >= 2400) break;
          run.candidates.push({...candidate,sourceId:range.sourceId});
        }
        run.scanned++;
        if (!await checkpoint('source analyzed',10+Math.floor(25*run.scanned/config.ranges.length))) return;
      }
      // Reuse prior selections, including rejected drafts, to avoid automatically recycling footage.
      const used = previousRuns.flatMap(item => item.result?.selections || []);
      const selected = chooseProductionCandidates(run.candidates,config,used);
      if (selected.length !== (config.mode === 'ranking' ? config.rankCount : 1)) fail(400,'Not enough unused source moments. Add more authorized footage or reduce the ranking size.');
      run.selections = selected;
      run.timeline = buildProductionTimeline(run);
      if (!await checkpoint('selected moments',40)) return;
    }
    if (run.selections && config.analysis === 'speech' && !config.narration && !run.captioned) {
      run.captionIndex ||= 0;
      while (run.captionIndex < run.timeline.clips.length) {
        const clip = run.timeline.clips[run.captionIndex];
        if (!await checkpoint('captions ' + (run.captionIndex+1),42)) return;
        const result = await execute('transcription',stageJob({doc:{...run.timeline,mode:'AI Clipping',clips:[{...clip,rank:undefined}],tracks:[]},clipId:clip.id}),db,storage,true);
        addTranscriptWords(run.timeline,clip,result.segments);
        run.captionIndex++;
        if (!await checkpoint('captions added',44)) return;
      }
      run.captioned = true;
    }
    if (config.mode === 'ranking' && config.narration && !run.narrated) {
      const timeline = run.timeline;
      if (!run.narrationScript) {
        if (!await checkpoint('writing narration',45)) return;
        const evidence = timeline.clips.map((clip,index)=>({clipId:clip.id,rank:clip.rank,
          label:clip.label,transcript:run.selections[index]?.text || ''}));
        if (config.useAI) {
          const chain = config.chain;
          if(!chain?.length || !sameAIChain(chain, taskChain(await getRoutingPolicy(db), 'automation'))) fail(409,'Free AI chain changed. Review and create a new run.');
          const result = await runTextTask({chain,task:'ranking-commentary',prompt:buildRankingCommentaryPrompt(evidence),
            runId:id,db,validate:output=>parseRankingCommentary(output,evidence)});
          run.narrationScript = [result.output.hook,...result.output.clips.map(c=>'Number '+c.rank+'. '+c.commentary)].join(' ');
        } else {
          // Scene boundaries alone cannot describe what is visible. Use factual rank labels only.
          run.narrationScript = [config.topic,...timeline.clips.map(c=>'Number '+c.rank+'.')].filter(Boolean).join(' ');
        }
        run.narrationAssetId = randomUUID();
        if (!await checkpoint('narration prepared',46)) return;
      }
      if (!run.narrationAudio) {
        if (!await checkpoint('generating voiceover',47)) return;
        run.narrationAudio = await execute('voiceover',stageJob({doc:timeline,text:run.narrationScript,
          generatedAssetId:run.narrationAssetId,transcribeCaptions:true}),db,storage,true);
        if (!await checkpoint('voiceover generated',48)) return;
      }
      const voice = run.narrationAudio;
      const length = validateDocument(timeline);
      if (voice.duration > length) fail(400,'Narration is longer than the ranking. Increase the target length or shorten commentary.');
      if(!timeline.assets.some(asset=>asset.id===voice.assetId)) timeline.assets.push({id:voice.assetId,name:'Generated ranking narration',kind:'audio',duration:voice.duration,license:'original'});
      timeline.tracks = [{id:randomUUID(),kind:'Voiceover',assetId:voice.assetId,start:0,end:voice.duration,offset:0,volume:100}];
      for (const segment of voice.segments || []) {
        for (const word of segment.words || []) {
          if (timeline.tracks.length>=1000 || !word.text?.trim() || !Number.isFinite(word.start) || !Number.isFinite(word.end)) continue;
          const start = Math.max(0,word.start);
          const end = Math.min(voice.duration,word.end);
          if (end-start>=0.011) timeline.tracks.push({id:randomUUID(),kind:'Captions',sourceJob:id,start,end,text:word.text.trim().slice(0,180)});
        }
      }
      if (timeline.tracks.length===1) fail(400,'Narration captions could not be transcribed. Check the Whisper model.');
      timeline.design = {...timeline.design,autoMix:true,requireNarration:true};
      run.narrated = true;
      if (!await checkpoint('narration attached',49)) return;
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
    if ((run.timeline || doc).mode === 'Ranking Videos') checkRankingReport(run.quality);
    else checkReport(run.quality);
    if (!run.etag) fail(409,'Missing storage version. Render a fresh draft.');
    await checkpoint('review',100,true);
  } catch (error) {
    const reason = error.status ? error.message : (error.stage || run.stage) + ' failed. ' + (error.publicDetail || 'Check the media worker.');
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
    if (['EACCES','ENOENT','AccessDenied','MEDIA_PYTHON_INVALID','PIPER_NOT_CONFIGURED','PIPER_MODEL_NOT_FOUND','PIPER_MODEL_INVALID'].includes(error.code)) state = 'awaiting_configuration';
    const updated = await jobs.updateMany({where:{...lease,state:'active'},data:{state,result:run}});
    if (!updated.count) {
      await jobs.updateMany({where:{...lease,state:'pausing'},data:{state:'paused',result:run}});
      await jobs.updateMany({where:{...lease,state:'cancelling'},data:{state:'cancelled',result:run}});
    } else if (retry) throw new Error('Temporary media failure');
    else if (run.dailyScheduleId && reason.includes('Not enough unused source moments')) {
      const schedule = await jobs.findUnique({where:{id:run.dailyScheduleId}});
      if (schedule?.state === 'enabled') await jobs.updateMany({where:{id:schedule.id,result:{equals:schedule.result}},
        data:{state:'paused',result:{...schedule.result,message:'No unused moments remain. Review footage and replace this schedule.'}}});
    }
  }
}
