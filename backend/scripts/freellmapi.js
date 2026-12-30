import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { aiProviders, createAIService } from '../src/services/ai.js';
import { resolveAIEnvironment } from '../src/services/ai-configuration.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const secretFile = resolve(root, '.env.freellmapi');
const commands = {
  start: ['up', '-d', '--wait', '--wait-timeout', '120', '--pull', 'missing'],
  stop: ['stop'],
  status: ['ps', '-a'],
  logs: ['logs', '--tail', '50', 'freellmapi']
};
class GatewayCommandError extends Error {}

export function ensureGatewaySecret(path, random = randomBytes) {
  try {
    writeFileSync(path, 'FREELLMAPI_STORAGE_KEY=' + random(32).toString('hex') + '\n', { flag: 'wx', mode: 0o600 });
    return true;
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  }
}

export function composeArguments(action, backendRoot = root) {
  if (!Object.hasOwn(commands, action)) throw new GatewayCommandError('Unknown gateway command.');
  return ['compose', '--project-name', 'momentgrid-freellmapi', '--env-file', resolve(backendRoot, '.env.freellmapi'), '-f', resolve(backendRoot, 'compose.freellmapi.yml'), ...commands[action]];
}

// Same effective configuration and allowlist used by the API and worker.
// Only reads /v1/models. Never submits an inference request.
export async function checkGateway(env = process.env, fetcher = fetch, db) {
  const effective = await resolveAIEnvironment(env, db, 'freellmapi');
  const provider = aiProviders(effective).find(item => item.id === 'freellmapi');
  if (!provider.ready) return { ready: false, message: provider.detail, models: [] };
  const models = await createAIService(env, fetcher, db).listModels('freellmapi');
  if (!models.length) return { ready: false, message: 'Gateway returned no ready allowlisted models. Check upstream keys, exact model IDs and free quota.', models: [] };
  return { ready: true, message: 'Gateway model discovery succeeded. No inference or independent billing check was performed.', models: models.map(model => model.id) };
}

async function main(action) {
  if (action === 'setup') {
    const created = ensureGatewaySecret(secretFile);
    console.log(created ? 'Created private .env.freellmapi. Back it up securely.' : 'Existing .env.freellmapi retained.');
    console.log('Next: npm run freellmapi:start');
    return;
  }
  if (action === 'check') {
    const { config } = await import('dotenv');
    config({ path: resolve(root, '.env') });
    let db;
    try {
      if (process.env.AI_PROVIDER_CONFIG_ENABLED === 'true') db = (await import('../src/config/prisma.js')).default;
      const result = await checkGateway(process.env, fetch, db);
      console.log(result.message);
      for (const model of result.models) console.log(model);
      if (!result.ready) process.exitCode = 1;
    } finally { await db?.$disconnect(); }
    return;
  }
  const args = composeArguments(action);
  if (!existsSync(secretFile)) throw new GatewayCommandError('Missing .env.freellmapi. Run npm run freellmapi:setup first. Do not replace a lost key for an existing gateway volume.');
  // The dedicated file, not a shell variable, controls gateway encryption.
  const env = { ...process.env };
  delete env.FREELLMAPI_STORAGE_KEY;
  const result = spawnSync('docker', args, { cwd: root, env, stdio: 'inherit' });
  if (result.error) throw new GatewayCommandError('Docker is unavailable. Install Docker and the Compose plugin on the backend host.');
  if (result.status !== 0) throw new GatewayCommandError('Gateway command failed. Check Docker/Compose and the private gateway logs.');
  if (action === 'start') console.log('FreeLLMAPI dashboard: http://127.0.0.1:3001 (keep port private).');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv[2]).catch(error => {
    // Only our own messages or the existing adapter's sanitized errors are shown.
    if (error instanceof GatewayCommandError || error.status) console.error(error.message);
    else console.error('FreeLLMAPI command failed. Check local configuration and permissions.');
    process.exitCode = 1;
  });
}
