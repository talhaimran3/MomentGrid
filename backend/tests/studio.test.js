import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import express from 'express';
import { validateDocument, assetKey } from '../src/services/studio-document.js';
import { createStudioRouter } from '../src/routes/studio.routes.js';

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
    doc => { doc.design.background = 'red:movie'; }
  ]) {
    const doc = document();
    mutate(doc);
    assert.throws(() => validateDocument(doc));
  }
  assert.equal(assetKey('a','b'), 'studio/a/media/b');
});
test('Studio enforces authentication, session-bound CSRF and project ownership', async () => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-very-long-for-studio-route-tests';
  const db = {
    studioProject: {
      findMany: async ({ where }) => { assert.equal(where.owner, 'talhatlh3@gmail.com'); return []; },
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
    assert.ok(Math.abs(Number(probe.format.duration) - 2) < 0.1);
    assert.equal(states.at(-1), 'completed');
  } finally { await rm(directory, { recursive: true, force: true }); }
});
