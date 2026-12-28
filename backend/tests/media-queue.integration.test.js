import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const redisUrl = process.env.TEST_REDIS_URL;

test('diagnostic job completes in isolated local Redis', { skip: !redisUrl, timeout: 120000 }, async () => {
  const url = new URL(redisUrl);
  assert.equal(url.protocol, 'redis:');
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname), 'Use local test Redis only.');
  const { QueueEvents } = await import('bullmq');
  const { redisConnectionOptions } = await import('../src/config/redis.js');
  const { createMediaQueue } = await import('../src/queues/media.queue.js');
  const { submitDiagnosticJob, submitRenderDiagnosticJob, getMediaJobStatus } = await import('../src/queues/media.jobs.js');
  const { startMediaWorker } = await import('../src/workers/media.worker.js');
  const { heartbeatKey, renderCheckKey } = await import('../src/queues/media.constants.js');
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
    if (process.env.TEST_FFMPEG === '1') {
      const render = await submitRenderDiagnosticJob(queue);
      const renderJob = await queue.getJob(render.id);
      const result = await renderJob.waitUntilFinished(events, 60000);
      assert.equal(result.codec, 'h264');
      assert.equal(result.width, 360);
      assert.equal(result.height, 640);
      assert.equal(result.durationSeconds, 1);
      const renderStatus = await getMediaJobStatus(queue, render.id);
      assert.equal(renderStatus.state, 'completed');
      assert.equal(renderStatus.progress, 100);
      assert.equal(renderStatus.result.codec, 'h264');
      assert.equal(JSON.parse(await client.get(renderCheckKey(name))).ok, true);
      assert.ok(await client.ttl(renderCheckKey(name)) > 0);
      // Change only the current test worker's executable configuration.
      const previous = process.env.FFMPEG_PATH;
      process.env.FFMPEG_PATH = '/nonexistent/momentgrid-ffmpeg';
      try {
        const failed = await submitRenderDiagnosticJob(queue);
        const failedJob = await queue.getJob(failed.id);
        await assert.rejects(failedJob.waitUntilFinished(events, 60000), /FFmpeg diagnostic failed/);
        const failedStatus = await getMediaJobStatus(queue, failed.id);
        assert.equal(failedStatus.state, 'failed');
        assert.equal(failedStatus.attemptsMade, 1);
        assert.equal(JSON.parse(await client.get(renderCheckKey(name))).ok, false);
      } finally {
        if (previous === undefined) delete process.env.FFMPEG_PATH;
        else process.env.FFMPEG_PATH = previous;
      }
    }
  } finally {
    if (media) await media.close();
    await events.close();
    const client = await queue.client;
    await client.del(heartbeatKey(name), renderCheckKey(name));
    await queue.obliterate({ force: true });
    await queue.close();
  }
});
