import test from 'node:test';
import assert from 'node:assert/strict';
import { getConnections } from '../src/services/connections.js';

test('missing settings never trigger infrastructure probes', async () => {
  let calls = 0;
  const check = async () => { calls += 1; };
  const result = await getConnections({}, { postgres: check, redis: check, r2: check });
  assert.equal(calls, 0);
  assert.equal(result.services.find(s => s.id === 'neon').status, 'not-configured');
  assert.equal(result.services.find(s => s.id === 'backend').status, 'connected');
});

test('configuration is distinct from successful verification', async () => {
  const env = { DATABASE_URL: 'private-db-example', REDIS_URL: 'private-redis-example', GEMINI_API_KEY: 'private-key-example' };
  const result = await getConnections(env, {
    postgres: async () => {},
    redis: async () => { throw new Error('private-redis-example'); },
    r2: async () => {}
  });
  assert.equal(result.services.find(s => s.id === 'neon').status, 'connected');
  assert.equal(result.services.find(s => s.id === 'redis').status, 'check-failed');
  assert.equal(result.services.find(s => s.id === 'gemini').status, 'configured');
  assert.equal(result.services.find(s => s.id === 'worker').status, 'planned');
  assert.ok(!JSON.stringify(result).includes('private-'));
});
