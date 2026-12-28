import 'dotenv/config';
import { startMediaWorker } from './media.worker.js';

try {
  const media = await startMediaWorker();
  console.log('MomentGrid diagnostic media worker started.');
  let stopping = false;
  async function stop() {
    if (stopping) return;
    stopping = true;
    try {
      await media.close();
    } catch {
      console.error('Media worker shutdown failed.');
      process.exitCode = 1;
    }
  }
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
} catch {
  console.error('Media worker startup failed. Check REDIS_URL and Redis connectivity.');
  process.exitCode = 1;
}
