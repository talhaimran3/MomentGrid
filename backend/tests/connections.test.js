import test from 'node:test';
import assert from 'node:assert/strict';
import { getConnections } from '../src/services/connections.js';

test('missing settings never trigger infrastructure or YouTube probes', async () => {
  let calls = 0;
  const check = async () => { calls += 1; };
  const result = await getConnections({}, {
    postgres: check, redis: check, r2: check, youtube: check
  });
  assert.equal(calls, 0);
  assert.equal(result.services.find(s => s.id === 'neon').status, 'not-configured');
  assert.equal(result.services.find(s => s.id === 'youtube').status, 'not-configured');
  assert.equal(result.services.find(s => s.id === 'backend').status, 'connected');
});

test('configured YouTube key is verified by a successful public API probe', async () => {
  let youtubeCalls = 0;
  const env = {
    DATABASE_URL: 'private-db-example',
    REDIS_URL: 'private-redis-example',
    YOUTUBE_API_KEY: 'private-youtube-key'
  };
  const result = await getConnections(env, {
    postgres: async () => {},
    redis: async () => { throw new Error('private-redis-example'); },
    r2: async () => {},
    youtube: async receivedEnv => {
      youtubeCalls += 1;
      assert.equal(receivedEnv.YOUTUBE_API_KEY, 'private-youtube-key');
    }
  });

  const youtube = result.services.find(s => s.id === 'youtube');
  assert.equal(youtubeCalls, 1);
  assert.equal(youtube.status, 'connected');
  assert.match(youtube.detail, /Public YouTube Data API request succeeded/);
  assert.equal(result.services.find(s => s.id === 'neon').status, 'connected');
  assert.equal(result.services.find(s => s.id === 'redis').status, 'check-failed');
  assert.ok(!JSON.stringify(result).includes('private-'));
});

test('failed YouTube probe reports failure without exposing provider errors', async () => {
  const result = await getConnections({ YOUTUBE_API_KEY: 'private-youtube-key' }, {
    postgres: async () => {},
    redis: async () => {},
    r2: async () => {},
    youtube: async () => { throw new Error('private-youtube-key'); }
  });

  const youtube = result.services.find(s => s.id === 'youtube');
  assert.equal(youtube.status, 'check-failed');
  assert.match(youtube.detail, /Check key restrictions, API enablement and quota/);
  assert.ok(!JSON.stringify(result).includes('private-youtube-key'));
});


test('stack catalog includes all architecture sections without duplicate IDs', async () => {
  const check = async () => {};
  const { services } = await getConnections({}, {
    postgres: check, redis: check, r2: check, youtube: check
  });
  const ids = services.map(item => item.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...new Set(services.map(item => item.category))], [
    'Application stack', 'Database', 'Queues', 'Storage', 'Media processing',
    'AI providers', 'Research', 'Publishing', 'Authentication', 'Automation',
    'Hosting', 'Development'
  ]);
  for (const id of ['react', 'vite', 'node', 'express', 'prisma', 'bullmq', 'ioredis',
    'aws-sdk', 'ffmpeg', 'scenedetect', 'whisper', 'opencv', 'netlify', 'render', 'github', 'codespaces']) {
    assert.ok(ids.includes(id), `Missing stack entry: ${id}`);
  }
  assert.equal(services.find(item => item.id === 'github').status, 'reference');
  assert.equal(services.find(item => item.id === 'bullmq').status, 'included');
  assert.equal(services.find(item => item.id === 'worker').status, 'not-configured');
});

test('worker status reflects a recent Redis heartbeat without claiming job success', async () => {
  const check = async () => {};
  for (const [heartbeat, expected] of [[true, 'connected'], [false, 'configured'], [undefined, 'configured']]) {
    const { services } = await getConnections({ REDIS_URL: 'test' }, {
      postgres: check, redis: async () => ({ heartbeat }), r2: check, youtube: check
    });
    assert.equal(services.find(item => item.id === 'worker').status, expected);
  }
});


test('FFmpeg status requires actual render evidence and distinguishes stopped workers', async () => {
  const check = async () => {};
  const checkedAt = new Date().toISOString();
  for (const [heartbeat, ok, expected] of [[true, true, 'connected'], [false, true, 'configured'], [true, false, 'check-failed']]) {
    const { services } = await getConnections({ REDIS_URL: 'test' }, {
      postgres: check, redis: async () => ({ heartbeat, render: { ok, checkedAt } }), r2: check, youtube: check
    });
    assert.equal(services.find(item => item.id === 'ffmpeg').status, expected);
  }
  const { services } = await getConnections({ REDIS_URL: 'test' }, {
    postgres: check, redis: async () => ({ heartbeat: true }), r2: check, youtube: check
  });
  assert.equal(services.find(item => item.id === 'ffmpeg').status, 'configured');
});

test('analysis cards reflect independent diagnostic results, not dependencies', async () => {
  const check = async () => {};
  const checkedAt = new Date().toISOString();
  const { services } = await getConnections({ REDIS_URL: 'test' }, {
    postgres: check, r2: check, youtube: check,
    redis: async () => ({ heartbeat: true, analysis: {
      scene: { ok: true, checkedAt }, duplicate: { ok: false, checkedAt }
    } })
  });
  assert.equal(services.find(item => item.id === 'scenedetect').status, 'connected');
  assert.equal(services.find(item => item.id === 'whisper').status, 'configured');
  assert.equal(services.find(item => item.id === 'opencv').status, 'check-failed');
});
