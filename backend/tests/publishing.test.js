import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { randomUUID } from 'node:crypto';
import { exportFiles, validateMetadata, parseSuggestions, youtubeSnippet } from '../src/services/publishing.js';
import { processPublishingUpload, processPublishingAnalysis } from '../src/services/publishing-worker.js';

const input = { title: 'Test title', description: 'Description', tags: ['test tag'], hashtags: ['#Test'], privacyStatus: 'PRIVATE', categoryId: '22', madeForKids: false, containsSyntheticMedia: false, rightsConfirmed: true, approval: true };

test('only completed Studio exports produce authorized storage paths', () => {
  const projectId = randomUUID(), id = randomUUID(), clip = randomUUID();
  const base = { id, projectId, kind: 'render', state: 'completed', result: { size: 100 } };
  assert.equal(exportFiles(base)[0].key, 'studio/' + projectId + '/exports/' + id + '.mp4');
  assert.deepEqual(exportFiles({ ...base, state: 'active' }), []);
  assert.deepEqual(exportFiles({ ...base, kind: 'voiceover' }), []);
  const clips = exportFiles({ ...base, kind: 'extract', result: { files: [{ id: clip, format: 'webm', size: 10 }, { id: '../bad', format: 'mp4', size: 2 }] } });
  assert.equal(clips.length, 1);
  assert.ok(clips[0].key.endsWith('/' + clip + '.webm'));
});

test('approval requires audience, rights and explicit consent; schedule is private and future', () => {
  assert.equal(validateMetadata(input, 0, true).madeForKids, false);
  for (const patch of [{ approval: false }, { rightsConfirmed: false }, { madeForKids: null }, { containsSyntheticMedia: null }, { title: '' }, { hashtags: ['not-a-hashtag'] }]) {
    assert.throws(() => validateMetadata({ ...input, ...patch }, 0, true));
  }
  const date = new Date(Date.now() + 3600000).toISOString();
  assert.throws(() => validateMetadata({ ...input, scheduledAt: date, privacyStatus: 'PUBLIC' }, Date.now(), true));
  assert.equal(validateMetadata({ ...input, scheduledAt: date }, Date.now(), true).scheduledAt.toISOString(), date);
  assert.throws(() => validateMetadata({ ...input, scheduledAt: new Date().toISOString() }, Date.now(), true));
  assert.throws(() => validateMetadata({ ...input, description: 'a'.repeat(5000) }, Date.now(), true));
});

test('model output is validated and hashtags are appended to the upload description', () => {
  const data = parseSuggestions(JSON.stringify(input));
  assert.deepEqual(data.tags, ['test tag']);
  assert.equal(youtubeSnippet({ ...data, categoryId: '22' }).description, 'Description\n\n#Test');
  assert.throws(() => parseSuggestions('unstructured response'));
  assert.throws(() => parseSuggestions(JSON.stringify({ ...input, tags: [] })));
  assert.throws(() => parseSuggestions(JSON.stringify({ ...input, title: 'a'.repeat(101) })));
});

function renderFixture(projectId, id) {
  return { projectId, id, kind:'render', state:'completed', result:{ size:3, quality:{
    version:2, sources:[{id:randomUUID(),name:'video'}], blockers:[], warnings:[], duplicates:[],
    narration:{required:false,audible:false}, truePeak:-2
  } } };
}

function fixture() {
  const id = randomUUID();
  const record = { ...input, id, channelId: 'channel', status: 'QUEUED', approvedAt: new Date(), attemptCount: 0, mediaAsset: { sizeBytes: 3n, mimeType: 'video/mp4', storageKey: 'studio/export.mp4' } };
  const render = renderFixture(randomUUID(), randomUUID());
  record.owner = 'test@example.com';
  record.mediaAsset.sourceReference = [render.projectId,render.id,render.id].join('/');
  record.mediaAsset.storageKey = exportFiles(render)[0].key;
  render.result.reviews = { [render.id]: { owner:record.owner, draftId:id, channelId:'channel',
    approvedAt:record.approvedAt.toISOString(), thumbnailId:null,
    permissions:[{id:render.result.quality.sources[0].id,basis:'original'}] } };
  const receipts = [];
  const db = {
    studioJob: { async findFirst() { return render; } },
    publishingJob: {
      async updateMany({ where, data }) {
        if (where.status && where.status !== record.status) return { count: 0 };
        if (where.analysisState && where.analysisState !== record.analysisState) return { count: 0 };
        if (where.analysisQueueId && where.analysisQueueId !== record.analysisQueueId) return { count: 0 };
        Object.assign(record, data); return { count: 1 };
      },
      async findUnique() { return record; },
      async update({ data }) { Object.assign(record, data); return record; }
    },
    publishingReceipt: { async create({ data }) { receipts.push(data); } },
    youtubeConnection: { async findUnique() { return { channelId: 'channel' }; } },
    async $transaction(promises) { return Promise.all(promises); }
  };
  const storage = () => ({ async get() { return { Body: Readable.from([Buffer.from('mp4')]), ContentLength: 3 }; } });
  const job = { id: 'analysis-1', data: { id, provider: 'groq', model: 'test', context: '' }, async updateProgress() {} };
  return { record, db, storage, job, receipts, render };
}

test('worker claims once, uploads approved metadata and persists receipt', async () => {
  const { record, db, storage, job, receipts } = fixture();
  let uploads = 0;
  record.scheduledAt = new Date(Date.now() + 3600000);
  const youtube = async () => ({
    channels: { async list() { return { data: { items: [{ id: 'channel' }] } }; } },
    videos: { async insert(params, options) {
      uploads++;
      assert.equal(params.requestBody.snippet.description, 'Description\n\n#Test');
      assert.equal(params.requestBody.status.selfDeclaredMadeForKids, false);
      assert.equal(params.requestBody.status.containsSyntheticMedia, false);
      assert.equal(params.requestBody.status.publishAt, record.scheduledAt.toISOString());
      assert.equal(params.requestBody.status.privacyStatus, 'private');
      assert.equal(options.retry, false);
      return { data: { id: 'abc123XYZ09', status: { privacyStatus: 'private' } } };
    } }
  });
  assert.equal((await processPublishingUpload(job, db, storage, youtube)).ok, true);
  assert.equal(record.status, 'PUBLISHED');
  assert.equal(receipts.length, 1);
  assert.equal((await processPublishingUpload(job, db, storage, youtube)).skipped, true);
  assert.equal(uploads, 1);
});

test('upload refuses a mismatched connected channel and never retries ambiguous failure', async () => {
  const { record, db, storage, job } = fixture();
  record.channelId = 'different';
  await assert.rejects(processPublishingUpload(job, db, storage, async () => { assert.fail('No upload'); }));
  assert.equal(record.status, 'FAILED');
  const next = fixture();
  let uploads = 0;
  const youtube = async () => ({
    channels: { async list() { return { data: { items: [{ id: 'channel' }] } }; } },
    videos: { async insert() { uploads++; throw new Error('connection lost'); } }
  });
  await assert.rejects(processPublishingUpload(next.job, next.db, next.storage, youtube));
  assert.match(next.record.errorMessage, /could not be confirmed/);
  await processPublishingUpload(next.job, next.db, next.storage, youtube);
  assert.equal(uploads, 1);
});

test('analysis uses exported speech and saves suggestions separately from draft', async () => {
  const { record, db, storage, job } = fixture();
  Object.assign(record, { status: 'DRAFT', analysisState: 'queued', analysisQueueId: job.id });
  const ai = { async generateText(provider, model, prompt, tokens) {
    assert.match(prompt, /spoken transcript/); assert.equal(tokens, 768);
    return JSON.stringify({ ...input, title: 'Suggested title' });
  } };
  await processPublishingAnalysis(job, db, storage, async () => 'spoken transcript', ai);
  assert.equal(record.analysisState, 'completed');
  assert.equal(record.analysis.title, 'Suggested title');
  assert.equal(record.title, input.title);
});

test('silent videos require visual notes instead of fabricated metadata', async () => {
  const { record, db, storage, job } = fixture();
  Object.assign(record, { status: 'DRAFT', analysisState: 'queued', analysisQueueId: job.id });
  await processPublishingAnalysis(job, db, storage, async () => '', { generateText() { assert.fail('No evidence'); } });
  assert.equal(record.analysisState, 'failed');
  assert.match(record.analysisError, /No speech/);
});

test('publishing routes require a signed session and session-bound mutation token', async () => {
  const { default: express } = await import('express');
  const { default: jwt } = await import('jsonwebtoken');
  const { createPublishingRouter } = await import('../src/routes/publishing.routes.js');
  const { createHmac } = await import('node:crypto');
  const old = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-session-key-with-32-characters-or-more';
  const email = 'talhatlh3@gmail.com';
  const session = jwt.sign({ email }, process.env.JWT_SECRET, { subject: 'owner', issuer: 'momentgrid', audience: 'momentgrid-app' });
  const token = createHmac('sha256', process.env.JWT_SECRET).update('publishing:' + session).digest('hex');
  const id = randomUUID(), projectId = randomUUID(), jobId = randomUUID();
  const render = renderFixture(projectId,jobId);
  const permissions = [{id:render.result.quality.sources[0].id,basis:'licensed'}];
  let status = 'DRAFT', queued = 0;
  const row = { id, owner: email, status, analysisState: 'idle', mediaAsset: { sourceReference: projectId + '/' + jobId + '/' + jobId, storageKey: 'studio/export.mp4', sizeBytes: 3n, originalFileName: 'Video' } };
  row.mediaAsset.storageKey = exportFiles(render)[0].key;
  const db = {
    async $transaction(callback) { return callback(db); },
    studioJob: {
      async findFirst() { return render; },
      async updateMany({data}) { Object.assign(render,data); return {count:1}; }
    },
    publishingJob: {
      async findFirst({ where }) { return where.owner === email && where.id === id ? { ...row, status } : null; },
      async updateMany({ data }) { if (status !== 'DRAFT') return { count: 0 }; status = data.status || status; return { count: 1 }; }
    },
    studioProject: { async findFirst({ where }) { return where.id === projectId && where.owner === email ? { id: projectId, assets: [], jobs: [] } : null; } },
    youtubeConnection: { async findUnique() { return { channelId: 'channel', scopes: 'https://www.googleapis.com/auth/youtube.upload' }; } }
  };
  const app = express();
  app.use(express.json());
  app.use('/api/publishing', createPublishingRouter(db, () => ({ async head() { return { ContentLength: 3 }; } }), () => ({ async add(name, data, options) { assert.equal(name,'publishing-upload'); assert.equal(data.id,id); assert.equal(options.attempts,1); queued++; } })));
  const server = app.listen(0,'127.0.0.1');
  try {
    await new Promise(resolve => server.once('listening',resolve));
    const path = 'http://127.0.0.1:' + server.address().port + '/api/publishing/drafts/' + id + '/approve';
    const post = (headers, data) => fetch(path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)});
    const auth = { Cookie: 'mg_session=' + session };
    assert.equal((await post({},input)).status,401);
    assert.equal((await post(auth,input)).status,403);
    const allowed = { ...auth, 'X-MomentGrid-Publishing': token };
    assert.equal((await post(allowed,{ ...input, approval:false, channelId:'channel' })).status,400);
    assert.equal((await post(allowed,{ ...input, channelId:'other' })).status,409);
    assert.equal(queued,0);
    assert.equal((await post(allowed,{ ...input, channelId:'channel' })).status,400);
    assert.equal(queued,0);
    assert.equal((await post(allowed,{ ...input, permissions, channelId:'channel' })).status,200);
    assert.deepEqual(render.result.reviews[jobId].permissions, permissions);
    assert.equal((await post(allowed,{ ...input, channelId:'channel' })).status,409);
    assert.equal(queued,1);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (old === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = old;
  }
});

test('worker stops before external access if review or technical checks are invalid', async () => {
  for (const change of [
    result => { delete result.reviews; },
    result => { delete result.quality; },
    result => { result.quality.narration.required = true; },
    result => { result.quality.truePeak = 0; },
    result => { result.quality.sources[0].id = randomUUID(); },
    result => { result.quality.blockers.push('Corrupt output'); }
  ]) {
    const {record,db,job,render} = fixture();
    change(render.result);
    let calls = 0;
    const external = () => { calls++; };
    await assert.rejects(processPublishingUpload(job,db,external,external));
    assert.equal(calls,0);
    assert.equal(record.status,'FAILED');
  }
});

test('permissions cover every distinct source and custom thumbnail exactly once', async () => {
  const {checkPermissions} = await import('../src/services/quality-control.js');
  const report = { sources:[{id:'video'},{id:'voice'}] };
  const entries = ['video','voice','image'].map(id => ({id,basis:'licensed'}));
  assert.deepEqual(checkPermissions(report,'image',entries),entries);
  assert.throws(() => checkPermissions(report,'image',entries.slice(0,2)));
  assert.throws(() => checkPermissions(report,'image',[entries[0],entries[1],entries[1]]));
  assert.throws(() => checkPermissions(report,'image',[entries[0],entries[1],{id:'image',basis:'unknown'}]));
});

test('workflow upload checks the downloaded R2 version even for a same-size replacement', async () => {
  const {record,job,db,render} = fixture();
  render.kind = 'workflow';
  Object.assign(render.result,{approvedAt:new Date().toISOString(),etag:'original',approvedETag:'original'});
  let uploads = 0;
  const storage = () => ({get:async () => ({
    Body:Readable.from([Buffer.from('new')]),ContentLength:3,ETag:'changed'
  })});
  const youtube = async () => ({
    channels:{list:async () => ({data:{items:[{id:'channel'}]}})},
    videos:{insert:async () => {uploads++;}}
  });
  await assert.rejects(processPublishingUpload(job,db,storage,youtube));
  assert.equal(uploads,0);
  assert.equal(record.status,'FAILED');
});
