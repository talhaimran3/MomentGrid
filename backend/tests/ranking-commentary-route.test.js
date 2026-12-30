import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import express from 'express';
import { createStudioRouter } from '../src/routes/studio.routes.js';

test('ranking commentary requires source rights, text consent and the configured free-only chain', async () => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-long-enough-for-ranking-commentary';
  const projectId = randomUUID();
  const owner = 'talhatlh3@gmail.com';
  const videoA = randomUUID();
  const videoB = randomUUID();
  const clipA = randomUUID();
  const clipB = randomUUID();
  const configuredChain = [{ provider: 'gemini', model: 'gemini-3.1-flash-lite', dailyTokenLimit: null, dailyRequestLimit: null }];
  const doc = {
    name: 'Ranking test', mode: 'Ranking Videos', script: '',
    assets: [
      { id: videoA, name: 'first.mp4', kind: 'video', duration: 3 },
      { id: videoB, name: 'second.mp4', kind: 'video', duration: 3 }
    ],
    clips: [
      { id: clipA, assetId: videoA, start: 0, end: 3, rank: 1, role: 'rank', label: 'First moment' },
      { id: clipB, assetId: videoB, start: 0, end: 3, rank: 2, role: 'rank', label: 'Second moment' }
    ],
    tracks: [],
    design: {
      ratio: '9:16', fit: 'contain', background: '#000000', textColor: '#ffffff',
      title: '', caption: '', watermark: '', fontSize: 48, volume: 100, muted: false
    }
  };
  const item = {
    id: projectId, owner, document: doc,
    assets: [
      { id: videoA, mimeType: 'video/mp4', ready: true },
      { id: videoB, mimeType: 'video/mp4', ready: true }
    ]
  };
  const queued = [];
  const db = {
    studioProject: {
      findMany: async () => [],
      findFirst: async ({ where }) => where.id === projectId && where.owner === owner ? item : null
    },
    studioJob: {
      count: async () => 0,
      create: async value => { queued.push({ created: value }); return {}; }
    },
    aiRoutingPolicy: {
      findUnique: async () => ({ id: 'workspace', chain: configuredChain, providerLimits: {} })
    },
    $transaction: async callback => callback(db)
  };
  const queue = () => ({ add: async (name, data) => { queued.push({ name, data }); } });
  const app = express();
  app.use(express.json());
  app.use('/studio', createStudioRouter(db, () => ({}), queue));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/studio';
  const cookie = 'mg_session=' + jwt.sign(
    { sub: 'owner', email: owner }, process.env.JWT_SECRET,
    { issuer: 'momentgrid', audience: 'momentgrid-app' }
  );
  try {
    const { csrfToken } = await (await fetch(base, { headers: { cookie } })).json();
    const request = body => fetch(base + '/' + projectId + '/jobs', {
      method: 'POST',
      headers: { cookie, 'Content-Type': 'application/json', 'X-MomentGrid-Studio': csrfToken },
      body: JSON.stringify({ kind: 'ranking-commentary', chain: configuredChain, ...body })
    });

    assert.equal((await request({ rightsConfirmed: true, consent: false })).status, 400);
    assert.equal((await request({ rightsConfirmed: false, consent: true })).status, 400);
    assert.equal((await request({ rightsConfirmed: true, consent: true, chain: [{ provider: 'gemini', model: 'different-model' }] })).status, 409);

    const response = await request({ rightsConfirmed: true, consent: true });
    assert.equal(response.status, 200);
    const job = queued.find(item => item.name === 'studio-ranking-commentary');
    assert.ok(job);
    assert.deepEqual(job.data.chain, configuredChain);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  }
});
