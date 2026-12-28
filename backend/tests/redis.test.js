import test from 'node:test';
import assert from 'node:assert/strict';
import { redisConnectionOptions } from '../src/config/redis.js';

test('Upstash TCP URL produces TLS connection options', () => {
  assert.deepEqual(redisConnectionOptions('rediss://default:a%40b@example.upstash.io:6379'), {
    host: 'example.upstash.io', port: 6379, db: 0, connectTimeout: 4000,
    username: 'default', password: 'a@b', tls: {}
  });
});

test('local Redis remains supported', () => {
  assert.deepEqual(redisConnectionOptions('redis://localhost:6380/2'), {
    host: 'localhost', port: 6380, db: 2, connectTimeout: 4000
  });
});

test('reject missing configuration, HTTP REST URLs and insecure Upstash URLs', () => {
  for (const value of ['', 'https://example.upstash.io', 'redis://example.upstash.io:6379', 'redis://localhost/not-a-db']) {
    assert.throws(() => redisConnectionOptions(value), /Redis|REDIS_URL/);
  }
});
