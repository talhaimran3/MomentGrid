import { DIAGNOSTIC_JOB } from '../queues/media.constants.js';

export async function processMediaJob(job) {
  if (job.name !== DIAGNOSTIC_JOB) {
    job.discard();
    throw new Error('Unsupported media job type.');
  }
  await job.updateProgress(50);
  await job.updateProgress(100);
  return { ok: true, type: DIAGNOSTIC_JOB };
}
