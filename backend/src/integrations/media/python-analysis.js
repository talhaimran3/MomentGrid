import { runMediaPython } from '../../config/media-python.js';
import { fileURLToPath } from 'node:url';
import { ANALYSIS_JOBS } from '../../queues/media.constants.js';

const script = fileURLToPath(new URL('../../../media-worker/analysis_cli.py', import.meta.url));

export async function runPythonDiagnostic(kind, env = process.env) {
  if (!Object.hasOwn(ANALYSIS_JOBS, kind)) throw new Error('Unsupported analysis diagnostic.');
  const { stdout } = await runMediaPython([script, 'diagnostic', kind], {
    env: { ...env, HF_HUB_OFFLINE: '1', HF_HUB_DISABLE_TELEMETRY: '1', UCX_VFS_ENABLE: 'n' },
    timeout: 180000, killSignal: 'SIGKILL', maxBuffer: 1024 * 1024
  });
  return JSON.parse(stdout);
}
