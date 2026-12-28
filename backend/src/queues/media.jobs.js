import { DIAGNOSTIC_JOB, FFMPEG_DIAGNOSTIC_JOB } from './media.constants.js';

// Only explicitly requested, harmless diagnostic jobs are supported.
export async function submitDiagnosticJob(queue) {
  const job = await queue.add(DIAGNOSTIC_JOB, {});
  return { id: job.id, name: job.name };
}

export async function submitRenderDiagnosticJob(queue) {
  const job = await queue.add(FFMPEG_DIAGNOSTIC_JOB, {}, { attempts: 1 });
  return { id: job.id, name: job.name };
}

export async function getMediaJobStatus(queue, id) {
  if (!id || typeof id !== 'string') throw new Error('A job ID is required.');
  const job = await queue.getJob(id);
  if (!job) return null;
  const state = await job.getState();
  return {
    id: job.id,
    name: job.name,
    state,
    progress: job.progress,
    attemptsMade: job.attemptsMade,
    failure: state === 'failed' && job.name === FFMPEG_DIAGNOSTIC_JOB
      ? 'Render diagnostic failed; check the worker binaries and scratch directory.' : undefined,
    result: [DIAGNOSTIC_JOB, FFMPEG_DIAGNOSTIC_JOB].includes(job.name) ? job.returnvalue : undefined
  };
}
