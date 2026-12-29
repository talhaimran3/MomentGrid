import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { runWithOllama } from './ollama-runtime.js';

const entries = {
  web: '../src/server.js',
  worker: '../src/workers/start-media-worker.js'
};
const mode = process.argv[2] || 'web';
const controller = new AbortController();
const shutdown = () => controller.abort();
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

try {
  if (!Object.hasOwn(entries, mode)) throw new Error('Choose web or worker.');
  const entry = fileURLToPath(new URL(entries[mode], import.meta.url));
  process.exitCode = await runWithOllama(entry, { signal: controller.signal });
} catch (error) {
  console.error('Managed Ollama:', error.message);
  process.exitCode = 1;
} finally {
  process.removeListener('SIGINT', shutdown);
  process.removeListener('SIGTERM', shutdown);
}
