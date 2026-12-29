import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runPythonDiagnostic } from '../src/integrations/media/python-analysis.js';
import { submitAnalysisDiagnosticJob } from '../src/queues/media.jobs.js';

const enabled = process.env.TEST_MEDIA_ANALYSIS === '1';
const whisper = process.env.TEST_WHISPER === '1';
const redisUrl = process.env.TEST_REDIS_URL;

test('analysis submission is explicit and limited to supported diagnostic types', async () => {
  const queue = { add: async (name, data, options) => {
    assert.deepEqual(data, {});
    assert.deepEqual(options, { attempts: 1 });
    return { id: '1', name };
  }};
  assert.equal((await submitAnalysisDiagnosticJob(queue, 'scene')).name, 'scene-diagnostic');
  await assert.rejects(submitAnalysisDiagnosticJob(queue, 'arbitrary'), /Unsupported/);
  await assert.rejects(runPythonDiagnostic('arbitrary'), /Unsupported/);
});

test('real Python scene and duplicate diagnostics clean scratch files', { skip: !enabled, timeout: 60000 }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'momentgrid-analysis-test-'));
  try {
    const env = { ...process.env, MEDIA_WORK_DIR: root };
    const scenes = await runPythonDiagnostic('scene', env);
    assert.equal(scenes.sceneCount, 2);
    assert.equal(scenes.scenes[0].end, 1);
    const duplicates = await runPythonDiagnostic('duplicate', env);
    assert.equal(duplicates.similar.similar, true);
    assert.equal(duplicates.different.similar, false);
    assert.deepEqual(await readdir(root), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('real local Faster-Whisper produces timestamps without a remote API', { skip: !whisper, timeout: 200000 }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'momentgrid-whisper-test-'));
  try {
    const result = await runPythonDiagnostic('transcription', { ...process.env, MEDIA_WORK_DIR: root });
    assert.ok(result.segments.some(segment => segment.words.length > 0));
    assert.match(result.segments.map(segment => segment.text).join(' '), /hello[, ]+world/i);
    assert.deepEqual(await readdir(root), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('real BullMQ analysis jobs complete and failures are recorded', { skip: !enabled || !redisUrl, timeout: 240000 }, async () => {
  const url = new URL(redisUrl);
  assert.equal(url.protocol, 'redis:');
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname));
  const { QueueEvents } = await import('bullmq');
  const { redisConnectionOptions } = await import('../src/config/redis.js');
  const { createMediaQueue } = await import('../src/queues/media.queue.js');
  const { getMediaJobStatus } = await import('../src/queues/media.jobs.js');
  const { startMediaWorker } = await import('../src/workers/media.worker.js');
  const { analysisCheckKey, heartbeatKey } = await import('../src/queues/media.constants.js');
  const name = `momentgrid-analysis-test-${randomUUID()}`;
  const queue = createMediaQueue(name, redisUrl);
  const events = new QueueEvents(name, { connection: redisConnectionOptions(redisUrl) });
  let media;
  try {
    await events.waitUntilReady();
    media = await startMediaWorker(name, redisUrl);
    const client = await queue.client;
    const kinds = ['scene', 'duplicate'];
    if (whisper) kinds.push('transcription');
    for (const kind of kinds) {
      const submitted = await submitAnalysisDiagnosticJob(queue, kind);
      const job = await queue.getJob(submitted.id);
      const result = await job.waitUntilFinished(events, 190000);
      assert.equal(result.ok, true);
      const status = await getMediaJobStatus(queue, submitted.id);
      assert.equal(status.state, 'completed');
      assert.equal(status.progress, 100);
      assert.equal(status.result.ok, true);
      assert.equal(JSON.parse(await client.get(analysisCheckKey(kind, name))).ok, true);
      assert.ok(await client.ttl(analysisCheckKey(kind, name)) > 0);
    }
    const previous = process.env.MOMENTGRID_PYTHON_PATH;
    process.env.MOMENTGRID_PYTHON_PATH = '/nonexistent/momentgrid-python';
    try {
      const submitted = await submitAnalysisDiagnosticJob(queue, 'scene');
      const job = await queue.getJob(submitted.id);
      await assert.rejects(job.waitUntilFinished(events, 10000), /Analysis diagnostic failed/);
      assert.equal((await getMediaJobStatus(queue, submitted.id)).attemptsMade, 1);
      assert.equal(JSON.parse(await client.get(analysisCheckKey('scene', name))).ok, false);
    } finally {
      if (previous === undefined) delete process.env.MOMENTGRID_PYTHON_PATH;
      else process.env.MOMENTGRID_PYTHON_PATH = previous;
    }
  } finally {
    if (media) await media.close();
    await events.close();
    const client = await queue.client;
    await client.del(heartbeatKey(name), ...['scene', 'duplicate', 'transcription'].map(kind => analysisCheckKey(kind, name)));
    await queue.obliterate({ force: true });
    await queue.close();
  }
});
