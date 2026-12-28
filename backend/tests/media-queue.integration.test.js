import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const redisUrl = process.env.TEST_REDIS_URL;

test('diagnostic job completes in isolated local Redis', { skip: !redisUrl, timeout: 30000 }, async () => {
  const url = new URL(redisUrl);
  assert.equal(url.protocol, 'redis:');
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname), 'Use local test Redis only.');
  const { QueueEvents } = await import('bullmq');
  const { redisConnectionOptions } = await import('../src/config/redis.js');
  const { createMediaQueue } = await import('../src/queues/media.queue.js');
  const { submitDiagnosticJob, getMediaJobStatus } = await import('../src/queues/media.jobs.js');
  const { startMediaWorker } = await import('../src/workers/media.worker.js');
  const { heartbeatKey } = await import('../src/queues/media.constants.js');
  const name = `momentgrid-test-${randomUUID()}`;
  const queue = createMediaQueue(name, redisUrl);
  const events = new QueueEvents(name, { connection: redisConnectionOptions(redisUrl) });
  let media;
  try {
    await events.waitUntilReady();
    const submitted = await submitDiagnosticJob(queue);
    assert.equal((await getMediaJobStatus(queue, submitted.id)).state, 'waiting');
    media = await startMediaWorker(name, redisUrl);
    const job = await queue.getJob(submitted.id);
    assert.deepEqual(await job.waitUntilFinished(events, 10000), { ok: true, type: 'diagnostic' });
    const status = await getMediaJobStatus(queue, submitted.id);
    assert.equal(status.state, 'completed');
    assert.equal(status.progress, 100);
    const client = await queue.client;
    assert.ok(await client.get(heartbeatKey(name)));
    assert.ok(await client.ttl(heartbeatKey(name)) > 0);
  } finally {
    if (media) await media.close();
    await events.close();
    const client = await queue.client;
    await client.del(heartbeatKey(name));
    await queue.obliterate({ force: true });
    await queue.close();
  }
});
