import 'dotenv/config';
import { getMediaQueue, closeMediaQueue } from './media.queue.js';
import { submitDiagnosticJob, submitRenderDiagnosticJob, submitAnalysisDiagnosticJob, getMediaJobStatus } from './media.jobs.js';

const [action, id] = process.argv.slice(2);
try {
  if (action === 'submit' && !id) {
    console.log(JSON.stringify(await submitDiagnosticJob(getMediaQueue()), null, 2));
  } else if (action === 'render-test' && !id) {
    console.log(JSON.stringify(await submitRenderDiagnosticJob(getMediaQueue()), null, 2));
  } else if (['scene-test', 'transcription-test', 'duplicate-test'].includes(action) && !id) {
    const kind = action.slice(0, -5);
    console.log(JSON.stringify(await submitAnalysisDiagnosticJob(getMediaQueue(), kind), null, 2));
  } else if (action === 'status' && id) {
    const status = await getMediaJobStatus(getMediaQueue(), id);
    if (!status) {
      console.error('Job not found or already removed.');
      process.exitCode = 1;
    } else {
      console.log(JSON.stringify(status, null, 2));
    }
  } else {
    console.error('Use npm run queue:submit, queue:render-test, queue:scene-test, queue:transcription-test, queue:duplicate-test or queue:status -- JOB_ID.');
    process.exitCode = 1;
  }
} catch {
  console.error('Queue operation failed. Check REDIS_URL and Redis connectivity.');
  process.exitCode = 1;
} finally {
  await closeMediaQueue();
}
