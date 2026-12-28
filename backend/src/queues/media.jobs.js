import { DIAGNOSTIC_JOB } from './media.constants.js';

// Until a media workflow is defined, only the harmless diagnostic job is supported.
export async function submitDiagnosticJob(queue) {
  const job = await queue.add(DIAGNOSTIC_JOB, {});
  return { id: job.id, name: job.name };
}

export async function getMediaJobStatus(queue, id) {
  if (!id || typeof id !== 'string') throw new Error('A job ID is required.');
  const job = await queue.getJob(id);
  if (!job) return null;
  return {
    id: job.id,
    name: job.name,
    state: await job.getState(),
    progress: job.progress,
    attemptsMade: job.attemptsMade,
    result: job.name === DIAGNOSTIC_JOB ? job.returnvalue : undefined
  };
}
