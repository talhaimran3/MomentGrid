import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { ANALYSIS_JOBS } from '../../queues/media.constants.js';

const run = promisify(execFile);
const script = fileURLToPath(new URL('../../../media-worker/analysis_cli.py', import.meta.url));

export async function runPythonDiagnostic(kind, env = process.env) {
  if (!Object.hasOwn(ANALYSIS_JOBS, kind)) throw new Error('Unsupported analysis diagnostic.');
  const { stdout } = await run(env.PYTHON_PATH || 'python', [script, 'diagnostic', kind], {
    env: { ...env, HF_HUB_OFFLINE: '1', HF_HUB_DISABLE_TELEMETRY: '1', UCX_VFS_ENABLE: 'n' },
    timeout: 180000, killSignal: 'SIGKILL', maxBuffer: 1024 * 1024
  });
  return JSON.parse(stdout);
}
