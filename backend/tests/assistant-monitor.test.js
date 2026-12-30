import test from 'node:test';
import assert from 'node:assert/strict';
import { getMediaWorkerHealth, runAssistantMonitoring } from '../src/services/assistant-monitor.js';

function fakeRedis({ value = null, failConnect = false } = {}) {
  return class FakeRedis {
    status = 'wait';
    constructor() {}
    on() {}
    async connect() {
      if (failConnect) throw new Error('connection failed');
      this.status = 'ready';
    }
    async ping() {}
    async get() { return value; }
    async quit() { this.status = 'end'; }
    disconnect() { this.status = 'end'; }
  };
}

test('worker health distinguishes fresh and stale Redis heartbeats', async () => {
  const now = Date.now();
  const online = await getMediaWorkerHealth({
    redisUrl: 'redis://localhost:6379',
    now,
    RedisClient: fakeRedis({ value: String(now - 30_000) })
  });
  assert.equal(online.redis, 'connected');
  assert.equal(online.worker, 'online');
  assert.equal(online.ageSeconds, 30);

  const offline = await getMediaWorkerHealth({
    redisUrl: 'redis://localhost:6379',
    now,
    RedisClient: fakeRedis({ value: String(now - 120_000) })
  });
  assert.equal(offline.redis, 'connected');
  assert.equal(offline.worker, 'offline');
});

test('worker health reports Redis outages and missing configuration safely', async () => {
  const unavailable = await getMediaWorkerHealth({
    redisUrl: 'redis://localhost:6379',
    RedisClient: fakeRedis({ failConnect: true })
  });
  assert.equal(unavailable.redis, 'unavailable');
  assert.equal(unavailable.worker, 'unknown');

  const missing = await getMediaWorkerHealth({ redisUrl: '' });
  assert.equal(missing.redis, 'not_configured');
  assert.equal(missing.worker, 'unknown');
});

test('monitoring creates dashboard-only alerts and upserts duplicate hourly events', async () => {
  const notifications = new Map();
  const db = {
    studioProject: { findMany: async () => [] },
    studioJob: { findMany: async () => [] },
    aiUsageEvent: { findMany: async () => [] },
    aiRoutingPolicy: { findUnique: async () => null },
    assistantNotification: {
      upsert: async ({ where, create, update }) => {
        const key = where.owner_dedupeKey.owner + ':' + where.owner_dedupeKey.dedupeKey;
        const existing = notifications.get(key);
        notifications.set(key, existing ? { ...existing, ...update } : create);
      }
    }
  };
  const workerHealth = async () => ({
    redis: 'connected', worker: 'offline', lastHeartbeatAt: null,
    ageSeconds: null, message: 'Worker heartbeat missing.'
  });
  const now = new Date('2026-12-30T12:00:00.000Z');
  const first = await runAssistantMonitoring({ db, now, workerHealth });
  const second = await runAssistantMonitoring({ db, now, workerHealth });

  assert.equal(first.ownersChecked, 5);
  assert.equal(first.worker, 'offline');
  assert.equal(first.notifications, 10, 'each account receives a worker alert and daily report');
  assert.equal(second.notifications, 10);
  assert.equal(notifications.size, 10, 'the same monitoring pass should update rather than duplicate alerts');
  assert.ok([...notifications.values()].every(item => item.owner && item.type));
});

test('monitoring warns when configured daily request thresholds reach 80 percent', async () => {
  const notifications = [];
  const db = {
    studioProject: { findMany: async () => [] },
    studioJob: { findMany: async () => [] },
    aiUsageEvent: {
      findMany: async () => [],
      count: async () => 4
    },
    aiRoutingPolicy: {
      findUnique: async () => ({
        providerLimits: {},
        chain: [{ provider: 'groq', model: 'openai/gpt-oss-120b', dailyRequestLimit: 5 }]
      })
    },
    assistantNotification: {
      upsert: async ({ create }) => notifications.push(create)
    }
  };
  const workerHealth = async () => ({
    redis: 'connected', worker: 'online', lastHeartbeatAt: new Date().toISOString(),
    ageSeconds: 5, message: 'Media worker heartbeat is current.'
  });
  const result = await runAssistantMonitoring({
    db,
    now: new Date('2026-12-30T12:00:00.000Z'),
    workerHealth
  });
  assert.equal(result.ownersChecked, 5);
  assert.equal(notifications.filter(item => item.type === 'quota_threshold').length, 5);
  assert.ok(notifications.filter(item => item.type === 'quota_threshold').every(item => item.severity === 'warning'));
});
