import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import express from 'express';
import { createStudioRouter } from '../src/routes/studio.routes.js';
import { voiceoverKey } from '../src/services/studio-document.js';

test('Studio accepts authenticated local voiceover jobs without requiring video media', async () => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-very-long-for-studio-voiceover-tests';
  const projectId = randomUUID();
  const owner = 'talhatlh3@gmail.com';
  const doc = {
    name: 'Voiceover test',
    mode: 'Manual Editing',
    script: 'A short local narration.',
    assets: [],
    clips: [],
    tracks: [],
    design: {
      ratio: '9:16',
      fit: 'contain',
      background: '#000000',
      textColor: '#ffffff',
      title: '',
      caption: '',
      watermark: '',
      fontSize: 48,
      volume: 100,
      muted: false
    }
  };
  const item = { id: projectId, owner, document: doc, assets: [] };
  let queued;
  const db = {
    studioProject: {
      findMany: async () => [],
      findFirst: async ({ where }) => where.id === projectId && where.owner === owner ? item : null
    },
    studioJob: {
      count: async () => 0,
      create: async () => ({})
    },
    $transaction: async callback => callback(db)
  };
  const queue = () => ({
    add: async (name, data) => { queued = { name, data }; }
  });
  const app = express();
  app.use(express.json());
  app.use('/studio', createStudioRouter(db, () => ({}), queue));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/studio';
  const cookie = 'mg_session=' + jwt.sign(
    { sub: 'owner', email: owner },
    process.env.JWT_SECRET,
    { issuer: 'momentgrid', audience: 'momentgrid-app' }
  );

  try {
    const list = await (await fetch(base, { headers: { cookie } })).json();
    const request = (text, transcribeCaptions = false) => fetch(base + '/' + projectId + '/jobs', {
      method: 'POST',
      headers: {
        cookie,
        'Content-Type': 'application/json',
        'X-MomentGrid-Studio': list.csrfToken
      },
      body: JSON.stringify({ kind: 'voiceover', text, transcribeCaptions })
    });

    const response = await request('Hello from MomentGrid.', true);
    assert.equal(response.status, 200);
    assert.equal(queued.name, 'studio-voiceover');
    assert.equal(queued.data.text, 'Hello from MomentGrid.');
    assert.equal(queued.data.transcribeCaptions, true);

    assert.equal((await request('')).status, 400);
    assert.equal((await request('x'.repeat(5001))).status, 400);
    assert.equal(voiceoverKey(projectId, 'job-id'), 'studio/' + projectId + '/voiceovers/job-id.wav');
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  }
});


test('Studio worker generates a WAV with the configured local Piper model', {
  skip: process.env.TEST_PIPER !== '1',
  timeout: 120000
}, async () => {
  const { processStudioJob } = await import('../src/services/studio-worker.js');
  const { randomUUID } = await import('node:crypto');
  const { Buffer } = await import('node:buffer');
  const projectId = randomUUID();
  const id = randomUUID();
  const doc = {
    name: 'Voiceover integration test',
    mode: 'Manual Editing',
    script: 'A short local narration.',
    assets: [],
    clips: [],
    tracks: [],
    design: {
      ratio: '9:16',
      fit: 'contain',
      background: '#000000',
      textColor: '#ffffff',
      title: '',
      caption: '',
      watermark: '',
      fontSize: 48,
      volume: 100,
      muted: false
    }
  };
  let result;
  let wav;
  const db = {
    studioJob: {
      findFirst: async () => ({ kind: 'voiceover' }),
      update: async ({ data }) => { if (data.result) result = data.result; }
    }
  };
  const storage = {
    put: async (key, body, mimeType, size) => {
      const chunks = [];
      for await (const chunk of body) chunks.push(chunk);
      wav = Buffer.concat(chunks);
      assert.match(key, new RegExp('/voiceovers/' + id + '\\.wav$'));
      assert.equal(mimeType, 'audio/wav');
      assert.equal(size, wav.length);
    },
    remove: async () => {}
  };
  await processStudioJob({
    name: 'studio-voiceover',
    data: { id, projectId, doc, text: 'Hello from MomentGrid.' },
    updateProgress: async () => {}
  }, db, () => storage);
  assert.ok(wav.length > 44);
  assert.equal(wav.subarray(0, 4).toString(), 'RIFF');
  assert.equal(wav.subarray(8, 12).toString(), 'WAVE');
  assert.ok(result.size > 0);
});


test('Studio streams completed voiceovers through the authenticated API', async () => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-very-long-for-studio-download-tests';
  const projectId = randomUUID();
  const jobId = randomUUID();
  const owner = 'talhatlh3@gmail.com';
  const item = { id: projectId, owner, assets: [] };
  const payload = Buffer.from('RIFF0000WAVE');
  const db = {
    studioProject: {
      findFirst: async ({ where }) => where.id === projectId && where.owner === owner ? item : null
    },
    studioJob: {
      findFirst: async ({ where }) => where.id === jobId && where.projectId === projectId
        ? { id: jobId, projectId, kind: 'voiceover', state: 'completed' }
        : null
    }
  };
  const storage = {
    get: async key => {
      assert.equal(key, voiceoverKey(projectId, jobId));
      const { Readable } = await import('node:stream');
      return { Body: Readable.from(payload), ContentLength: payload.length };
    }
  };
  const app = express();
  app.use(express.json());
  app.use('/studio', createStudioRouter(db, () => storage, () => ({})));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/studio';
  const cookie = 'mg_session=' + jwt.sign(
    { sub: 'owner', email: owner },
    process.env.JWT_SECRET,
    { issuer: 'momentgrid', audience: 'momentgrid-app' }
  );

  try {
    const response = await fetch(base + '/' + projectId + '/jobs/' + jobId + '/download', { headers: { cookie } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'audio/wav');
    assert.match(response.headers.get('content-disposition'), /momentgrid-voiceover\.wav/);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), payload);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  }
});
