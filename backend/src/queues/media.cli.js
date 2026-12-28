import 'dotenv/config';
import { getMediaQueue, closeMediaQueue } from './media.queue.js';
import { submitDiagnosticJob, submitRenderDiagnosticJob, getMediaJobStatus } from './media.jobs.js';

const [action, id] = process.argv.slice(2);
try {
  if (action === 'submit' && !id) {
    console.log(JSON.stringify(await submitDiagnosticJob(getMediaQueue()), null, 2));
  } else if (action === 'render-test' && !id) {
    console.log(JSON.stringify(await submitRenderDiagnosticJob(getMediaQueue()), null, 2));
  } else if (action === 'status' && id) {
    const status = await getMediaJobStatus(getMediaQueue(), id);
    if (!status) {
      console.error('Job not found or already removed.');
      process.exitCode = 1;
    } else {
      console.log(JSON.stringify(status, null, 2));
    }
  } else {
    console.error('Use npm run queue:submit, npm run queue:render-test or npm run queue:status -- JOB_ID.');
    process.exitCode = 1;
  }
} catch {
  console.error('Queue operation failed. Check REDIS_URL and Redis connectivity.');
  process.exitCode = 1;
} finally {
  await closeMediaQueue();
}
