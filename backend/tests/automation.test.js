import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { Readable } from 'node:stream';
import jwt from 'jsonwebtoken';
import express from 'express';
import { createAutomationRouter } from '../src/routes/automation.routes.js';
import { processAutomation, prepareRun } from '../src/services/automation.js';
import { exportFiles } from '../src/services/publishing.js';
import { validateDocument } from '../src/services/studio-document.js';

function fixture(mode = 'highlight') {
  const sourceId = randomUUID();
  const project = {id:randomUUID(),owner:'talhatlh3@gmail.com',assets:[{id:sourceId,ready:true}],document:{
    name:'Demo',mode:'Manual Editing',script:'',tracks:[],assets:[{id:sourceId,kind:'video',name:'Test',duration:60}],
    clips:[{id:randomUUID(),assetId:sourceId,start:0,end:1}],
    design:{ratio:'9:16',fit:'contain',background:'#000000',textColor:'#ffffff',title:'',caption:'',watermark:'',fontSize:42,volume:100,muted:false}
  }};
  const input = {projectId:project.id,mode,sourceId,start:5,end:45,resolution:720,rightsConfirmed:true};
  const row = {projectId:project.id,id:randomUUID(),kind:'workflow',state:'waiting',progress:0,result:prepareRun(project,input)};
  const job = {data:{id:row.id,ticket:row.result.ticket},attemptsMade:0};
  const db = {
    async $transaction(fn) { return fn(db); },
    studioProject:{async findMany(){return [{...project,jobs:[row]}];},async findFirst({where}) { if (where.id === project.id && where.owner === project.owner) return project; }},
    studioJob:{
      async findFirst({where}) {
        if (where.project && where.project.owner !== project.owner) return null;
        return where.id === row.id ? structuredClone(row) : null;
      },
      async count(){return 0;},
      async findMany(){return [];},
      async create({data}){Object.assign(row,data);return row;},
      async updateMany({where,data}){
        if (where.id !== row.id || where.state !== row.state) return {count:0};
        if (where.result?.path && where.result.equals !== row.result.ticket) return {count:0};
        if (where.result && !where.result.path && JSON.stringify(where.result.equals) !== JSON.stringify(row.result)) return {count:0};
        Object.assign(row, structuredClone(data));
        return {count:1};
      }
    }
  };
  const output = {size:120,etag:'v1',quality:{version:2,blockers:[],warnings:[],duplicates:[],sources:[{id:sourceId}],
    narration:{required:false,audible:false},truePeak:-2}};
  const transcript = {segments:[{start:1,end:24,text:'A story.',words:[{start:1,end:2,text:'A'}]}]};
  return {row,job,project,input,db,output,transcript};
}

test('one worker claims the run and a transient render retry reuses the timed edit',async () => {
  const {row,job,db,transcript,output,project} = fixture();
  const calls = [];
  async function execute(stage,child) {
    calls.push(stage);
    if (stage === 'transcription') return transcript;
    const doc = child.data.doc;
    assert.equal(validateDocument(doc),23);
    assert.equal(doc.clips[0].start,6);
    assert.equal(doc.tracks[0].start,0);
    assert.equal(doc.design.autoMix,true);
    if (calls.length === 2) throw Object.assign(new Error(),{code:'ETIMEDOUT'});
    return output;
  }
  const run = () => processAutomation(job,db,null,execute);
  const first = await Promise.allSettled([run(),run()]);
  assert.equal(first.filter(x => x.status === 'rejected').length,1);
  assert.equal(row.state,'waiting');
  job.attemptsMade++;
  await run();
  await run();
  assert.deepEqual(calls,['transcription','render','render']);
  assert.equal(row.state,'awaiting_approval');
  assert.deepEqual(exportFiles(row),[]);
  assert.equal(project.document.clips[0].start,0);
});

test('pause and cancel are honored after transcription, before editing',async () => {
  for (const [requested,expected] of [['pausing','paused'],['cancelling','cancelled']]) {
    const {row,job,db,transcript} = fixture();
    await processAutomation(job,db,null,async stage => {
      assert.equal(stage,'transcription');
      row.state = requested;
      return transcript;
    });
    assert.equal(row.state,expected);
    assert.deepEqual(row.result.transcript,transcript);
    assert.equal(row.result.edited,undefined);
  }
});

test('rights, invalid scan windows, quota and configuration errors stop work',async () => {
  const {input,project} = fixture();
  for (const override of [{rightsConfirmed:false},{end:90},{start:-1},{sourceId:randomUUID()}]) {
    assert.throws(() => prepareRun(project,{...input,...override}));
  }
  for (const [code,state] of [['EACCES','awaiting_configuration'],['429','awaiting_quota'],['ETIMEDOUT','failed']]) {
    const {row,job,db} = fixture();
    job.attemptsMade = 2;
    await processAutomation(job,db,null,async () => {throw Object.assign(new Error(),{code});});
    assert.equal(row.state,state);
  }
});

test('QC blockers stop a saved timeline before approval',async () => {
  const {row,job,db,output} = fixture('timeline');
  output.quality.blockers.push('Missing narration');
  await processAutomation(job,db,null,async () => output);
  assert.equal(row.state,'failed');
  assert.equal(row.result.history.at(-1).error,'Missing narration');
  assert.deepEqual(exportFiles(row),[]);
});

test('authenticated scheduling, pause, stale delivery, review and changed object checks',async () => {
  const {row,db,project,input,output} = fixture('timeline');
  const old = process.env.JWT_SECRET;
  process.env.JWT_SECRET = randomUUID();
  const token = jwt.sign({email:project.owner},process.env.JWT_SECRET,{issuer:'momentgrid',subject:'owner',audience:'momentgrid-app'});
  const queued = [];
  let etag = 'changed';
  const app = express();
  app.use(express.json());
  app.use(createAutomationRouter(db,() => ({add:async (name,data,opts) => queued.push({name,data,opts})}),
    () => ({head:async () => ({ETag:etag,ContentLength:120})})));
  const server = app.listen(0,'127.0.0.1');
  try {
    await new Promise(resolve => server.once('listening',resolve));
    const url = 'http://127.0.0.1:' + server.address().port;
    const headers = {Cookie:'mg_session=' + token,'Content-Type':'application/json'};
    const post = (path,body={}) => fetch(url+path,{method:'POST',headers,body:JSON.stringify(body)});
    assert.equal((await fetch(url+'/runs')).status,401);
    assert.equal((await post('/runs',input)).status,403);
    headers['X-MomentGrid-Automation'] = (await (await fetch(url+'/runs',{headers})).json()).csrfToken;
    const scheduledAt = new Date(Date.now()+60000).toISOString();
    assert.equal((await post('/schedules',{...input,scheduledAt})).status,201);
    assert.ok(queued[0].opts.delay > 0);
    const path = '/runs/'+row.id+'/';
    assert.equal((await post(path+'pause')).status,200);
    assert.equal((await post(path+'resume')).status,200);
    await processAutomation(queued[0],db,null,async () => assert.fail('stale job executed'));
    assert.equal(row.state,'waiting');
    await processAutomation(queued[1],db,null,async () => output);
    assert.equal((await post(path+'approve',{approval:true})).status,409);
    etag = 'v1';
    assert.equal((await post(path+'approve',{})).status,400);
    assert.equal((await post(path+'approve',{approval:true})).status,200);
    assert.equal(exportFiles(row).length,1);
    assert.equal(queued.length,2);
    row.result.etag = 'replacement';
    assert.deepEqual(exportFiles(row),[]);
    project.owner = 'another@example.com';
    assert.equal((await fetch(url+path+'quality',{headers})).status,404);
  } finally {
    server.close();
    if (old === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = old;
  }
});

test('workflow runs the real Studio renderer and stores QC before review',{skip:process.env.TEST_FFMPEG !== '1'},async () => {
  const {job,db,row} = fixture('timeline');
  const bytes = execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','testsrc2=size=160x120:rate=30:duration=1',
    '-c:v','libx264','-threads','1','-f','matroska','-']);
  let uploaded = 0;
  const storage = () => ({
    get:async () => ({Body:Readable.from([bytes]),ContentLength:bytes.length}),
    async put(key,stream) {
      for await (const chunk of stream) uploaded += chunk.length;
      return {ETag:'v1'};
    }
  });
  await processAutomation(job,db,storage);
  assert.equal(row.state,'awaiting_approval',JSON.stringify(row.result.history));
  assert.equal(row.result.size,uploaded);
  assert.ok(uploaded > 1000);
  assert.equal(row.result.quality.version,2);
});

test('persisted ranking chain ignores JSON key order but blocks changed models and limits', async () => {
  for (const changed of [false, true]) {
    const { row, job, db, project, input, output } = fixture();
    const saved = { provider: 'gemini', model: 'gemini-3.1-flash-lite', dailyTokenLimit: null, dailyRequestLimit: 5 };
    const persisted = { dailyRequestLimit: changed ? 6 : 5, model: saved.model, provider: saved.provider, dailyTokenLimit: null };
    db.aiRoutingPolicy = { findUnique: async () => ({ chain: [saved], providerLimits: {} }) };
    row.result = prepareRun(project, {
      ...input, mode: 'ranking', ranges: [{ sourceId: input.sourceId, start: 0, end: 45 }],
      targetSeconds: 16, rankCount: 2, analysis: 'scenes', useAI: true, chain: [persisted]
    });
    job.data.ticket = row.result.ticket;
    const calls = [];
    await processAutomation(job, db, null, async (stage, child) => {
      calls.push(stage);
      if (stage === 'scenes') return { scenes: [{ start: 0, end: 8 }, { start: 10, end: 18 }] };
      assert.equal(child.data.doc.design.autoMix, true);
      return output;
    });
    if (changed) {
      assert.equal(row.state, 'failed');
      assert.match(row.result.history.at(-1).error, /Free AI chain changed/);
      assert.deepEqual(calls, []);
    } else {
      assert.equal(row.state, 'awaiting_approval', JSON.stringify(row.result.history));
      assert.deepEqual(calls, ['scenes', 'render']);
    }
  }
});
