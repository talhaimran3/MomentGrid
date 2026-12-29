import 'dotenv/config';
import { resolveMediaPython } from '../config/media-python.js';
import { startMediaWorker } from './media.worker.js';

try {
  // Keep FFmpeg-only jobs available even if Python still needs configuration.
  try { console.log('MomentGrid media Python:', resolveMediaPython()); }
  catch (error) { console.warn('MomentGrid media Python:', error.publicDetail || 'Check media Python configuration.'); }
  const media = await startMediaWorker();
  console.log('MomentGrid diagnostic media worker started.', { pid: process.pid });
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
