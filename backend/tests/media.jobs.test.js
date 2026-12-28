import test from 'node:test';
import assert from 'node:assert/strict';
import { submitDiagnosticJob, getMediaJobStatus } from '../src/queues/media.jobs.js';
import { processMediaJob } from '../src/workers/media.processor.js';

test('producer submits only the diagnostic job', async () => {
  const queue = { add: async (name, data) => {
    assert.equal(name, 'diagnostic');
    assert.deepEqual(data, {});
    return { id: '1', name };
  }};
  assert.deepEqual(await submitDiagnosticJob(queue), { id: '1', name: 'diagnostic' });
});

test('processor updates progress and rejects unsupported work without retry', async () => {
  const progress = [];
  assert.deepEqual(await processMediaJob({
    name: 'diagnostic', updateProgress: async value => progress.push(value)
  }), { ok: true, type: 'diagnostic' });
  assert.deepEqual(progress, [50, 100]);
  let discarded = false;
  await assert.rejects(processMediaJob({ name: 'unknown', discard: () => { discarded = true; } }), /Unsupported/);
  assert.equal(discarded, true);
});

test('status handles existing and missing jobs', async () => {
  const queue = { getJob: async id => id === '1' ? {
    id, name: 'diagnostic', progress: 100, attemptsMade: 1,
    getState: async () => 'completed', returnvalue: { ok: true }
  } : null };
  assert.equal((await getMediaJobStatus(queue, '1')).state, 'completed');
  assert.equal(await getMediaJobStatus(queue, 'missing'), null);
  await assert.rejects(getMediaJobStatus(queue, ''), /required/);
});
