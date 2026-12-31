import test from 'node:test';
import assert from 'node:assert/strict';
import { retryStudioJob } from '../src/services/studio-jobs.js';

function fixture({ projectExists = true, changedProject = false, activeJobs = 0 } = {}) {
  const document = { name: 'Test project', clips: [], assets: [] };
  const project = { id: 'project-1', owner: 'owner@example.com', document };
  const original = {
    id: 'job-old', projectId: project.id, kind: 'render', state: 'failed',
    result: { diagnostic: { code: 'FFMPEG_FAILED' } }
  };
  const previousData = { id: original.id, projectId: project.id, doc: changedProject ? { ...document, name: 'Old version' } : document };
  const created = [];
  const queued = [];
  const db = {
    studioProject: {
      findMany: async () => [{...project, assets: [], jobs: [original, ...created]}],
      findFirst: async ({ where }) => where.id === project.id && where.owner === project.owner && projectExists ? project : null
    },
    studioJob: {
      findFirst: async ({ where }) => where.id === original.id && where.projectId === project.id ? original : null,
      count: async ({ where }) => where.state ? activeJobs : 1,
      create: async ({ data }) => { created.push(data); return data; },
      update: async ({ where, data }) => ({ id: where.id, ...data })
    },
    $transaction: async callback => callback(db)
  };
  const queue = {
    getJob: async id => id === original.id ? {
      name: 'studio-render',
      data: previousData,
      getState: async () => 'failed'
    } : null,
    add: async (name, data, options) => queued.push({ name, data, options })
  };
  return { db, queue, created, queued, project, original };
}

test('approved retry preserves the original job parameters and creates a fresh job', async () => {
  const state = fixture();
  const result = await retryStudioJob({
    owner: 'owner@example.com', projectId: 'project-1', jobId: 'job-old',
    db: state.db, queue: state.queue
  });
  assert.equal(result.projectId, 'project-1');
  assert.equal(result.kind, 'render');
  assert.notEqual(result.id, 'job-old');
  assert.equal(state.created.length, 1);
  assert.equal(state.created[0].state, undefined);
  assert.deepEqual(state.queued[0].data.doc, state.project.document);
  assert.equal(state.queued[0].name, 'studio-render');
  assert.equal(state.queued[0].options.jobId, result.id);
  assert.equal(state.queued[0].options.attempts, 1);
});

test('retry rejects jobs belonging to another account', async () => {
  const state = fixture({ projectExists: false });
  await assert.rejects(
    retryStudioJob({ owner: 'other@example.com', projectId: 'project-1', jobId: 'job-old', db: state.db, queue: state.queue }),
    error => error.status === 404
  );
  assert.equal(state.queued.length, 0);
});

test('retry rejects a job when the project changed after the original run', async () => {
  const state = fixture({ changedProject: true });
  await assert.rejects(
    retryStudioJob({ owner: 'owner@example.com', projectId: 'project-1', jobId: 'job-old', db: state.db, queue: state.queue }),
    error => error.status === 409 && /Project changed/.test(error.message)
  );
  assert.equal(state.queued.length, 0);
});

test('retry rejects a project that already has an active job', async () => {
  const state = fixture({ activeJobs: 1 });
  await assert.rejects(
    retryStudioJob({ owner: 'owner@example.com', projectId: 'project-1', jobId: 'job-old', db: state.db, queue: state.queue }),
    error => error.status === 409 && /already running/.test(error.message)
  );
  assert.equal(state.queued.length, 0);
});

test('ranking visual analysis cannot retry without fresh approval', async () => {
  const state = fixture();
  state.original.kind = 'ranking-analysis';
  await assert.rejects(retryStudioJob({
    owner: 'owner@example.com', projectId: 'project-1', jobId: 'job-old',
    db: state.db, queue: state.queue
  }), error => error.status === 409 && /reconfirm consent/.test(error.message));
  assert.equal(state.queued.length, 0);
});
