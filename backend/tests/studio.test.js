import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import express from 'express';
import { validateDocument, assetKey } from '../src/services/studio-document.js';
import { createStudioRouter } from '../src/routes/studio.routes.js';
import { rankingDefaults } from '../../frontend/src/features/editor/studio-tools.js';

function document() {
  const video = randomUUID();
  const audio = randomUUID();
  return { name: 'Test', mode: 'Manual Editing', script: '', assets: [
    { id: video, name: 'test.mp4', kind: 'video', duration: 3 },
    { id: audio, name: 'test.wav', kind: 'audio', duration: 2 }
  ], clips: [{ id: randomUUID(), assetId: video, start: 0, end: 3 }],
  tracks: [{ id: randomUUID(), kind: 'Audio', assetId: audio, start: 1, end: 3, offset: 0, volume: 50 }],
  design: { ratio: '9:16', fit: 'contain', background: '#000000', textColor: '#ffffff', title: '', caption: '', watermark: '', fontSize: 48, volume: 100, muted: false } };
}
test('Studio validates trims, audio bounds, and rejects render injection', () => {
  assert.equal(validateDocument(document()), 3);
  for (const mutate of [
    doc => { doc.clips[0].end = 4; },
    doc => { doc.tracks[0].offset = 1; },
    doc => { doc.design.fit = 'cover;movie=/etc/passwd'; },
    doc => { doc.assets[0].id = '../../etc/passwd'; },
    doc => { doc.design.background = 'red:movie'; },
    doc => { doc.clips[0].commentary = 'x'.repeat(181); }
  ]) {
    const doc = document();
    mutate(doc);
    assert.throws(() => validateDocument(doc));
  }
  assert.equal(assetKey('a','b'), 'studio/a/media/b');
});
test('Ranking layout settings validate and legacy layouts keep their defaults', () => {
  const current = document();
  current.mode = 'Ranking Videos';
  current.design.ranking = { ...rankingDefaults };
  assert.equal(validateDocument(current), 3);

  const legacy = document();
  legacy.mode = 'Ranking Videos';
  legacy.design.ranking = {
    activeColor: '#ffcf55', hiddenColor: '#888888', listColor: '#ffffff',
    highlight: '', font: 'sans-serif', fontSize: 42,
    videoTop: 43, videoHeight: 54, listTop: 13, reveal: true
  };
  assert.equal(validateDocument(legacy), 3);

  for (const listPosition of ['above-video', 'below-video', 'over-video', 'custom']) {
    const positioned = document();
    positioned.mode = 'Ranking Videos';
    positioned.design.ranking = { ...rankingDefaults, listPosition };
    assert.equal(validateDocument(positioned), 3);
  }

  for (const mutate of [
    value => { value.videoLeft = 50; value.videoRight = 45; },
    value => { value.listLeft = 50; value.listRight = 45; },
    value => { value.listBottom = value.listTop; },
    value => { value.listSpacing = 2.1; },
    value => { value.videoFit = 'stretch'; },
    value => { value.listPosition = 'sideways'; }
  ]) {
    const invalid = document();
    invalid.mode = 'Ranking Videos';
    invalid.design.ranking = { ...rankingDefaults };
    mutate(invalid.design.ranking);
    assert.throws(() => validateDocument(invalid));
  }
});

test('Studio enforces authentication, session-bound CSRF and project ownership', async () => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-very-long-for-studio-route-tests';
  const db = {
    studioProject: {
      findMany: async ({ where }) => { if (where) assert.equal(where.owner, 'talhatlh3@gmail.com'); return []; },
      findFirst: async ({ where }) => { assert.equal(where.owner, 'talhatlh3@gmail.com'); return null; }
    }
  };
  const app = express();
  app.use(express.json());
  app.use('/studio', createStudioRouter(db));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/studio';
  const cookie = 'mg_session=' + jwt.sign({ sub: 'owner', email: 'talhatlh3@gmail.com' }, process.env.JWT_SECRET, { issuer: 'momentgrid', audience: 'momentgrid-app' });
  try {
    assert.equal((await fetch(url)).status, 401);
    const list = await (await fetch(url, { headers: { cookie } })).json();
    assert.ok(list.csrfToken);
    assert.equal((await fetch(url + '/unknown', { method: 'PUT', headers: { cookie, 'Content-Type': 'application/json' }, body: '{}' })).status, 403);
    assert.equal((await fetch(url + '/unknown', { method: 'PUT', headers: { cookie, 'Content-Type': 'application/json', 'X-MomentGrid-Studio': list.csrfToken }, body: '{}' })).status, 404);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previous;
  }
});

test('Studio worker renders source video, still image, audio and timed text', { skip: process.env.TEST_FFMPEG !== '1', timeout: 90000 }, async () => {
  const { execFileSync } = await import('node:child_process');
  const { mkdtemp, readFile, rm, writeFile } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { Readable } = await import('node:stream');
  const { processStudioJob } = await import('../src/services/studio-worker.js');
  const directory = await mkdtemp(join(tmpdir(), 'studio-test-'));
  const doc = document();
  doc.assets[0].duration = 1;
  doc.assets[1].duration = 1;
  doc.clips[0].end = 1;
  const still = randomUUID();
  doc.assets.push({ id: still, name: 'still.png', kind: 'image', duration: 1 });
  doc.clips.push({ id: randomUUID(), assetId: still, start: 0, end: 1 });
  doc.tracks[0].start = 0.5;
  doc.tracks[0].end = 1.5;
  doc.tracks.push({ id: randomUUID(), kind: 'Captions', text: "100%: test's caption", start: 0.2, end: 0.8 });
  const fixture = async (name, args) => {
    const file = join(directory, name);
    execFileSync('ffmpeg', ['-v', 'error', ...args, '-threads', '1', file]);
    return readFile(file);
  };
  try {
    const files = new Map([
      [doc.assets[0].id, await fixture('clip.mp4', ['-f', 'lavfi', '-i', 'testsrc2=size=160x120:rate=30', '-f', 'lavfi', '-i', 'sine=frequency=300', '-t', '1', '-c:v', 'libx264', '-c:a', 'aac'])],
      [doc.assets[1].id, await fixture('audio.wav', ['-f', 'lavfi', '-i', 'sine=frequency=400', '-t', '1'])],
      [still, await fixture('image.png', ['-f', 'lavfi', '-i', 'color=blue:size=120x160', '-frames:v', '1'])]
    ]);
    const states = [];
    const db = { studioJob: { findFirst: async () => ({ kind: 'render' }), findMany: async () => [], update: async ({ data }) => states.push(data.state) } };
    const output = join(directory, 'result.mp4');
    const storage = {
      get: async key => { const data = files.get(key.split('/').at(-1)); return { ContentLength: data.length, Body: Readable.from(data) }; },
      put: async (key, body) => { const chunks = []; for await (const chunk of body) chunks.push(chunk); await writeFile(output, Buffer.concat(chunks)); }
    };
    await processStudioJob({ name: 'studio-render', data: { id: randomUUID(), projectId: randomUUID(), doc, resolution: 720 }, updateProgress: async () => {} }, db, () => storage);
    const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', output]));
    assert.equal(probe.streams[0].codec_name, 'h264');
    assert.equal(probe.streams[0].width, 720);
    assert.equal(probe.streams[0].height, 1280);
    assert.equal(probe.streams[1].codec_name, 'aac');
    const audioStream = probe.streams.find(stream => stream.codec_type === 'audio');
    assert.ok(audioStream);
    assert.ok(Number(audioStream.duration || probe.format.duration) >= 1.9, 'mixed audio should cover the full video timeline');
    assert.ok(Math.abs(Number(probe.format.duration) - 2) < 0.1);
    assert.equal(states.at(-1), 'completed');
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('long sources, bounded trim output, independent ranking, and clipped track offsets', async () => {
  const { validateSelection, documentForClip } = await import('../src/services/studio-document.js');
  const { normalizeRanks, assignRank, orderRanks, rangesForInterval } = await import('../../frontend/src/features/editor/studio-tools.js');
  const doc = document();
  doc.assets[0].duration = 7200;
  doc.clips[0] = { ...doc.clips[0], start: 3600, end: 3603, speed: 1.5, rank: 2 };
  const other = { id: randomUUID(), assetId: doc.assets[0].id, start: 6500, end: 6502, rank: 1 };
  doc.clips.push(other);
  doc.tracks = [{ id: randomUUID(), kind: 'Captions', start: 1.5, end: 3, text: 'test' }];
  doc.mode = 'Ranking Videos';
  assert.equal(validateDocument(doc), 4);
  assert.deepEqual(validateSelection(doc, [other.id]), [other]);
  assert.throws(() => validateSelection(doc, [other.id, other.id]));
  const cut = documentForClip(doc, other);
  assert.equal(cut.mode, 'AI Clipping');
  assert.equal(cut.tracks[0].start, 0);
  assert.equal(cut.tracks[0].end, 1);
  assert.equal(cut.clips.length, 1);
  const ranked = normalizeRanks(doc.clips);
  assert.deepEqual(orderRanks(ranked, 'ascending').map(c => c.rank), [1,2]);
  assert.deepEqual(assignRank(ranked, other.id, 2).map(c => c.rank), [1,2]);
  assert.deepEqual(rangesForInterval(3600, 3665, 30), [{start:3600,end:3630},{start:3630,end:3660},{start:3660,end:3665}]);
  doc.clips[1].rank = 2;
  assert.throws(() => validateDocument(doc));
});

test('private R2 upload signs size, type and no-overwrite header', async () => {
  const { createR2Storage } = await import('../src/integrations/storage/r2.js');
  const storage = createR2Storage({ R2_ENDPOINT: 'https://example.r2.cloudflarestorage.com', R2_BUCKET:'test', R2_ACCESS_KEY_ID:'test', R2_SECRET_ACCESS_KEY:'test' });
  const url = new URL(await storage.createUploadUrl('test/asset','video/mp4',12345));
  assert.equal(url.searchParams.get('X-Amz-SignedHeaders'), 'content-length;content-type;host;if-none-match');
  assert.equal(url.searchParams.get('X-Amz-Expires'), '900');
});

test('real FFmpeg creates ranked compilation and independent batch MP4s plus ZIP', { skip: process.env.TEST_FFMPEG !== '1', timeout: 120000 }, async () => {
  const { execFileSync } = await import('node:child_process');
  const { mkdtemp, readFile, rm, writeFile } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { Readable } = await import('node:stream');
  const { processStudioJob } = await import('../src/services/studio-worker.js');
  const { rankingDefaults } = await import('../../frontend/src/features/editor/studio-tools.js');
  const directory = await mkdtemp(join(tmpdir(), 'studio-ranking-'));
  try {
    const fixture = join(directory, 'source.mp4');
    execFileSync('ffmpeg', ['-v','error','-f','lavfi','-i','testsrc2=size=160x120:rate=30','-t','3','-c:v','libx264','-threads','1',fixture]);
    const data = await readFile(fixture);
    const doc = document();
    doc.assets = [doc.assets[0]];
    doc.clips = [
      { id:randomUUID(), assetId:doc.assets[0].id, start:0, end:1, rank:2, label:'Second', caption:'First shown', speed:1, fade:true, zoom:1.2, cropX:30, fit:'cover' },
      { id:randomUUID(), assetId:doc.assets[0].id, start:1, end:3, rank:1, label:'Winner', speed:2 }
    ];
    doc.tracks = [];
    doc.mode = 'Ranking Videos';
    doc.design = { ...doc.design, title:'Ranking test', ranking:{ ...rankingDefaults, highlight:'Synthetic' } };
    const outputs = new Map();
    let result;
    let kind = 'render';
    const db = { studioJob: { findFirst: async () => ({kind}), findMany: async () => [], update: async ({data}) => { if (data.result) result=data.result; } } };
    const storage = {
      get: async () => ({ ContentLength:data.length, Body:Readable.from(data) }),
      put: async (key, body) => {
        const parts=[]; for await(const chunk of body) parts.push(chunk);
        const path=join(directory, 'output-'+outputs.size); await writeFile(path,Buffer.concat(parts)); outputs.set(key,path);
      },
      remove: async key => outputs.delete(key)
    };
    const job = { name:'studio-render', data:{ id:randomUUID(),projectId:randomUUID(),doc,resolution:1080 }, updateProgress:async()=>{} };
    await processStudioJob(job,db,()=>storage);
    const probe = path => JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',path]));
    const ranked = probe([...outputs.values()][0]);
    assert.equal(ranked.streams[0].width,1080);
    assert.equal(ranked.streams[0].height,1920);
    assert.ok(Math.abs(Number(ranked.format.duration)-2)<0.15);
    assert.ok(result.size);
    // Confirm the active rank highlight changes position between the first and second frames.
    const activeRows = time => {
      const frame = execFileSync('ffmpeg',['-v','error','-ss',String(time),'-i',[...outputs.values()][0],'-vf','crop=1080:800:0:0,scale=270:200','-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'],{maxBuffer:1000000});
      let count=0, rows=0;
      for(let y=52;y<123;y++) for(let x=0;x<270;x++) {
        const i=(y*270+x)*3;
        if(frame[i]>170 && frame[i+1]>100 && frame[i+1]<235 && frame[i+2]<140 && frame[i]-frame[i+2]>65) { count++; rows+=y; }
      }
      assert.ok(count>5,'rank accent pixels found');
      return rows/count;
    };
    assert.ok(activeRows(0.35)>activeRows(1.35), 'rank #2 highlights below rank #1');
    outputs.clear();
    kind='extract';
    job.name='studio-extract';
    job.data={...job.data,id:randomUUID(),resolution:720,clipIds:doc.clips.map(c=>c.id)};
    await processStudioJob(job,db,()=>storage);
    assert.equal(result.files.length,2);
    assert.ok(result.zipSize>0);
    assert.equal(outputs.size,3);
    for(const [key,path] of outputs) if(key.endsWith('.mp4')) assert.ok(Math.abs(Number(probe(path).format.duration)-1)<0.15);
    const zip=[...outputs.entries()].find(([key])=>key.endsWith('.zip'))[1];
    const listing=execFileSync('python',['-m','zipfile','-l',zip],{encoding:'utf8'});
    assert.equal((listing.match(/\.mp4/g)||[]).length,2);
    outputs.clear();
    job.data = { ...job.data, id: randomUUID(), clipIds: [doc.clips[1].id], format: 'webm' };
    await processStudioJob(job, db, () => storage);
    assert.equal(result.files.length, 1);
    assert.equal(result.files[0].format, 'webm');
    assert.equal(result.zipSize, 0);
    const [webmKey, webmPath] = [...outputs.entries()][0];
    assert.match(webmKey, /\.webm$/);
    const webm = probe(webmPath);
    assert.equal(webm.streams[0].codec_name, 'vp9');
    assert.equal(webm.streams[1].codec_name, 'opus');
    assert.equal(webm.streams[0].width, 720);
    assert.ok(Math.abs(Number(webm.format.duration) - 1) < 0.15);
    outputs.clear();
    job.data = { ...job.data, id: randomUUID(), format: 'mp4', exportStyle: 'original' };
    await processStudioJob(job, db, () => storage);
    const original = probe([...outputs.values()][0]);
    assert.deepEqual([original.streams[0].width, original.streams[0].height], [160, 120]);
    assert.ok(Math.abs(Number(original.format.duration) - 2) < 0.15);
    assert.equal(result.files[0].quality.framing.detected, false);
  } finally { await rm(directory,{recursive:true,force:true}); }
});

test('Studio upload reservation, verification and batch job selection enforce limits', async () => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-very-long-for-studio-route-tests';
  const projectId = randomUUID();
  const doc = document();
  doc.assets = [doc.assets[0]];
  doc.tracks = [];
  const item = { id:projectId, owner:'talhatlh3@gmail.com', document:doc, assets:[], updatedAt:new Date() };
  const records = [];
  let head = null;
  let submitted;
  const db = {
    $transaction: async fn => fn(db),
    studioProject: {
      findMany: async () => [],
      findFirst: async ({where}) => where.owner===item.owner && where.id===item.id ? item : null,
      updateMany: async ({data}) => { item.document=data.document;item.updatedAt=data.updatedAt;return {count:1}; }
    },
    studioAsset:{
      findMany:async()=>item.assets,
      create:async({data})=>{item.assets.push(data);return data;},
      update:async({where,data})=>Object.assign(item.assets.find(a=>a.id===where.projectId_id.id),data)
    },
    studioJob:{count:async()=>records.length,create:async({data})=>records.push(data),findFirst:async({where})=>records.find(j=>j.id===where.id && j.projectId===where.projectId)}
  };
  const storage = () => ({ head:async()=>head, createUploadUrl:async(key,mime,size)=>'https://example.test/upload?size='+size });
  const queue = () => ({add:async(name,data)=>{submitted={name,data};}});
  const app=express();app.use(express.json());app.use('/studio',createStudioRouter(db,storage,queue));
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/studio';
  const cookie='mg_session='+jwt.sign({sub:'owner',email:item.owner},process.env.JWT_SECRET,{issuer:'momentgrid',audience:'momentgrid-app'});
  try {
    const list=await (await fetch(url,{headers:{cookie}})).json();
    const request=(path,method,body)=>fetch(url+path,{method,headers:{cookie,'Content-Type':'application/json','X-MomentGrid-Studio':list.csrfToken},body:JSON.stringify(body)});
    const base='/'+projectId, path=base+'/media/'+doc.assets[0].id;
    const size=100*1024*1024;
    assert.equal((await request(path+'/upload','POST',{sizeBytes:401*1024*1024,mimeType:'video/mp4'})).status,400);
    const reservation=await (await request(path+'/upload','POST',{sizeBytes:size,mimeType:'video/mp4'})).json();
    assert.match(reservation.url,/example\.test/);
    assert.equal(item.assets[0].ready,false);
    assert.equal((await request(base,'PUT',doc)).status,400);
    head={ContentLength:size-1,ContentType:'video/mp4'};
    assert.equal((await request(path+'/complete','POST',{})).status,409);
    head={ContentLength:size,ContentType:'video/mp4'};
    assert.equal((await request(path+'/complete','POST',{})).status,200);
    assert.equal(item.assets[0].ready,true);
    assert.equal((await request(base,'PUT',doc)).status,200);
    assert.equal((await request(base+'/jobs','POST',{kind:'extract',clipIds:[randomUUID()],resolution:1080})).status,400);
    assert.equal((await request(base+'/jobs','POST',{kind:'extract',clipIds:[doc.clips[0].id],resolution:1080,format:'exe'})).status,400);
    assert.equal((await request(base+'/jobs','POST',{kind:'render',resolution:1080,format:'webm'})).status,400);
    assert.equal((await request(base+'/jobs','POST',{kind:'extract',clipIds:[doc.clips[0].id],resolution:1080,format:'webm'})).status,200);
    assert.equal(submitted.data.format,'webm');
    assert.equal(submitted.name,'studio-extract');
    assert.deepEqual(submitted.data.clipIds,[doc.clips[0].id]);
    assert.equal(submitted.data.exportStyle, 'styled');
    assert.equal((await request(base+'/jobs','POST',{kind:'extract',clipIds:[doc.clips[0].id],resolution:1080,exportStyle:'invalid'})).status,400);
    records.length = 0; // Previous mocked export has finished.
    assert.equal((await request(base+'/jobs','POST',{kind:'extract',clipIds:[doc.clips[0].id],resolution:1080,exportStyle:'original'})).status,200);
    assert.equal(submitted.data.exportStyle,'original');
  } finally {
    await new Promise(resolve=>server.close(resolve));
    if(previous===undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET=previous;
  }
});

test('timeline seek and split keep source boundaries, speed, volume, and duration', async () => {
  const { splitVideoClip, locateTimelinePosition, timelineDuration } = await import('../../frontend/src/features/editor/studio-tools.js');
  const first = { id: 'first', start: 24, end: 30, speed: 2, volume: 40, rank: 1, caption: 'Keep me' };
  const second = { id: 'second', start: 80, end: 84, speed: 0.5 };
  assert.deepEqual(locateTimelinePosition([first, second], 4), { id: 'second', position: 0.5 });
  assert.deepEqual(locateTimelinePosition([first, second], 3), { id: 'second', position: 0 });
  assert.deepEqual(locateTimelinePosition([first, second], 11), { id: 'second', position: 4 });
  const halves = splitVideoClip(first, 2.25, 'new');
  assert.equal(halves[0].end, 26.25);
  assert.equal(halves[1].start, 26.25);
  assert.equal(halves[1].end, 30);
  assert.equal(halves[1].volume, 40);
  assert.equal(halves[1].caption, 'Keep me');
  assert.equal(halves[1].rank, undefined);
  assert.equal(timelineDuration(halves), timelineDuration([first]));
  assert.equal(splitVideoClip(first, 0, 'bad'), null);
  assert.equal(splitVideoClip(first, 6, 'bad'), null);
  assert.ok(splitVideoClip({ start:0, end:0.1 }, 0.05, 'short'));
});

test('linked captions must match source timing and use validated styles', async () => {
  const { captionDefaults } = await import('../../frontend/src/features/editor/caption-timing.js');
  const doc = document();
  doc.design.captions = {...captionDefaults};
  const caption = { id:randomUUID(), kind:'Captions', text:'word', start:1, end:2,
    sourceClipId:doc.clips[0].id, sourceStart:1, sourceEnd:2 };
  doc.tracks.push(caption);
  assert.equal(validateDocument(doc),3);
  caption.start = 0.5;
  assert.throws(() => validateDocument(doc));
  caption.start = 1;
  doc.design.captions.font = 'invalid';
  assert.throws(() => validateDocument(doc));
});


test('persistent clip transforms are bounded and preserve old documents', () => {
  const doc = document();
  const before = validateDocument(doc);
  Object.assign(doc.clips[0], {positionX:35, positionY:-50, rotation:90, opacity:70, flipX:true, flipY:false});
  assert.equal(validateDocument(doc),before);
  for (const [key,value] of [['positionX',101],['positionY',-101],['rotation',181],['opacity',-1],['flipX','true']]) {
    const prior = doc.clips[0][key];
    doc.clips[0][key] = value;
    assert.throws(() => validateDocument(doc));
    doc.clips[0][key] = prior;
  }
});

test('project metadata endpoint lists folders and renames only owned projects with CSRF', async () => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-very-long-for-studio-metadata-tests';
  const owner = 'talhatlh3@gmail.com';
  const projectId = randomUUID();
  const initial = document();
  const item = { id:projectId, owner, document:initial, updatedAt:new Date(), assets:[] };
  const db = {
    studioProject: {
      findMany: async ({where}) => !where || where.owner === owner ? [item] : [],
      findFirst: async ({where}) => where.id === projectId && where.owner === owner ? item : null,
      updateMany: async ({where,data}) => {
        assert.equal(where.id,projectId);
        assert.equal(where.owner,owner);
        assert.equal(where.updatedAt,item.updatedAt);
        item.document=data.document;
        return {count:1};
      }
    }
  };
  const app = express();
  app.use(express.json());
  app.use('/studio',createStudioRouter(db));
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  const base='http://127.0.0.1:'+server.address().port+'/studio';
  const cookieFor=email=>'mg_session='+jwt.sign({sub:'owner',email},process.env.JWT_SECRET,{issuer:'momentgrid',audience:'momentgrid-app'});
  async function session(email) {
    const cookie=cookieFor(email);
    const list=await (await fetch(base,{headers:{cookie}})).json();
    return {cookie,list,headers:{cookie,'Content-Type':'application/json','X-MomentGrid-Studio':list.csrfToken}};
  }
  try {
    const mine=await session(owner);
    assert.equal(mine.list.projects[0].folder,'');
    const url=base+'/'+projectId+'/metadata';
    const body=JSON.stringify({name:'Top 5',folder:'Ranking'});
    assert.equal((await fetch(url,{method:'POST',headers:{cookie:mine.cookie,'Content-Type':'application/json'},body})).status,403);
    const other=await session('talhaimran.cce@gmail.com');
    assert.equal((await fetch(url,{method:'POST',headers:other.headers,body})).status,404);
    assert.equal((await fetch(url,{method:'POST',headers:mine.headers,body:JSON.stringify({name:'Test',folder:'a/b'})})).status,400);
    const response=await fetch(url,{method:'POST',headers:mine.headers,body});
    assert.equal(response.status,200);
    assert.deepEqual(await response.json(),{name:'Top 5',folder:'Ranking'});
    assert.deepEqual(item.document,{...initial,name:'Top 5',folder:'Ranking'});
    assert.equal((await session(owner)).list.projects[0].folder,'Ranking');
  } finally {
    await new Promise(resolve=>server.close(resolve));
    if(previous===undefined)delete process.env.JWT_SECRET;else process.env.JWT_SECRET=previous;
  }
});

test('ranking visual analysis requires consent, owned ready sources and the saved free vision chain', async () => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-very-long-for-ranking-vision';
  const doc = document();
  doc.mode = 'Ranking Videos';
  const item = { id: randomUUID(), owner: 'talhatlh3@gmail.com', document: doc, updatedAt:new Date(),
    assets: [{ id: doc.assets[0].id, ready: true }] };
  const chain = [{ provider: 'gemini', model: 'gemini-3.1-flash-lite', dailyTokenLimit: null, dailyRequestLimit: null }];
  const queued = [];
  const db = {
    studioProject: { findMany: async () => [], findFirst: async ({ where }) => where.id === item.id && where.owner === item.owner ? item : null },
    aiRoutingPolicy: { findUnique: async () => ({ chain, providerLimits: {} }) },
    studioJob: { count: async () => 0, create: async () => {} },
    $transaction: async fn => fn(db)
  };
  const app = express();
  app.use(express.json());
  app.use('/studio', createStudioRouter(db, () => ({}), () => ({ add: async (...args) => queued.push(args) })));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try {
    const url = 'http://127.0.0.1:' + server.address().port + '/studio';
    const cookie = 'mg_session=' + jwt.sign({ sub: 'owner', email: item.owner }, process.env.JWT_SECRET, { issuer: 'momentgrid', audience: 'momentgrid-app' });
    const list = await (await fetch(url, { headers: { cookie } })).json();
    const request = patch => fetch(url + '/' + item.id + '/jobs', {
      method: 'POST', headers: { cookie, 'Content-Type': 'application/json', 'X-MomentGrid-Studio': list.csrfToken },
      body: JSON.stringify({ kind: 'ranking-analysis', chain, rightsConfirmed: true, consent: true, ...patch })
    });
    assert.equal((await request({ consent: false })).status, 400);
    assert.equal((await request({ rightsConfirmed: false })).status, 400);
    assert.equal((await request({ chain: [{ ...chain[0], model: 'unapproved' }] })).status, 409);
    item.assets[0].ready = false;
    assert.equal((await request({})).status, 409);
    assert.equal(queued.length, 0);
    item.assets[0].ready = true;
    assert.equal((await request({})).status, 200);
    assert.equal(queued[0][0], 'studio-ranking-analysis');
    assert.deepEqual(queued[0][1].chain, chain);
    assert.equal(queued[0][2].attempts, 1);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previous;
  }
});
