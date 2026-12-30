import { spawn, execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { parse } from 'dotenv';
import { composeArguments } from './freellmapi.js';
import { ollamaRuntimeConfig } from './ollama-runtime.js';

const backend = fileURLToPath(new URL('../', import.meta.url));
const frontend = resolve(backend, '../frontend');
const exec = promisify(execFile);
const log = message => console.log('[workspace] ' + message);

export function workspacePlan(env, args = []) {
  if (args.some(arg => !['--ollama', '--no-gateway'].includes(arg))) {
    throw new Error('Usage: npm run dev [-- --ollama | --no-gateway]');
  }
  const port = Number(env.PORT || 5000);
  if (!Number.isInteger(port) || port < 1024 || port > 65535 || port === 5173 || port === 3001) {
    throw new Error('PORT must be a valid port other than 5173 or 3001.');
  }
  let gateway = false;
  try {
    const url = new URL(env.FREELLMAPI_BASE_URL || '');
    gateway = ['localhost', '127.0.0.1'].includes(url.hostname) && url.protocol === 'http:' &&
      url.port === '3001' && ['/', '/v1', '/v1/'].includes(url.pathname) && !url.username && !url.password && !url.search && !url.hash;
  } catch { /* Unconfigured or differently hosted gateways are not managed. */ }
  const ollama = args.includes('--ollama') ? ollamaRuntimeConfig(env) : null;
  if (ollama && [port, 5173, 3001].includes(ollama.port)) throw new Error('Ollama must use a separate port.');
  return { port, gateway: gateway && !args.includes('--no-gateway'), ollama };
}

function availablePort(port, service) {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', () => reject(new Error(service + ' port ' + port + ' is occupied. Stop the existing service first.')));
    probe.listen(port, '127.0.0.1', () => probe.close(resolve));
  });
}

// Own a separate process group so Node's watch process, Vite and worker subprocesses
// are stopped together, without killing unrelated terminal sessions.
export function launch(name, command, args, options = {}) {
  const grouped = process.platform !== 'win32';
  const child = spawn(command, args, { ...options, detached: grouped, shell: false, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const [stream, output] of [[child.stdout, console.log], [child.stderr, console.error]]) {
    createInterface({ input: stream }).on('line', line => output('[' + name + '] ' + line));
  }
  let ended = false;
  const done = new Promise(resolve => {
    child.once('error', error => { ended = true; resolve({ name, error }); });
    child.once('exit', (code, signal) => { ended = true; resolve({ name, code, signal }); });
  });
  return {
    name, done, exited: () => ended,
    signal(signal) {
      if (!child.pid) return;
      try {
        if (grouped) process.kill(-child.pid, signal);
        else if (!ended) child.kill(signal);
      } catch (error) { if (error.code !== 'ESRCH') throw error; }
    }
  };
}

export async function stopChildren(children, graceMs = 30000) {
  for (const child of children) child.signal('SIGTERM');
  await Promise.race([Promise.all(children.map(child => child.done)), delay(graceMs, undefined, { ref: false })]);
  // Also signal the process group when the parent has exited but left descendants.
  for (const child of children) child.signal('SIGKILL');
}

export async function waitReady(url, check, signal, children = [], timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (!signal.aborted && Date.now() < deadline && !children.some(child => child.exited())) {
    try {
      const response = await fetch(url, { redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(1000)]) });
      if (response.ok && await check(response)) return;
    } catch { /* Local service may still be starting. */ }
    await delay(250);
  }
  if (!signal.aborted) throw new Error('Service did not become ready at ' + url + '. Check the labelled logs above.');
}

// No application env file or gateway encryption secret is passed to Docker as a shell override.
function dockerEnv() {
  const env = { ...process.env };
  delete env.FREELLMAPI_STORAGE_KEY;
  return env;
}

async function gatewayAlreadyRunning() {
  const args = composeArguments('status').slice(0, -2).concat('ps', '--status', 'running', '--quiet', 'freellmapi');
  try {
    const { stdout } = await exec('docker', args, { cwd: backend, env: dockerEnv(), timeout: 10000 });
    return Boolean(stdout.trim());
  } catch { throw new Error('Cannot inspect FreeLLMAPI Docker project. Check Docker and Compose or use npm run dev -- --no-gateway.'); }
}

async function runGatewayCommand(action, children) {
  const child = launch('freellmapi', process.execPath, [resolve(backend, 'scripts/freellmapi.js'), action], { cwd: backend, env: dockerEnv() });
  children.push(child);
  const result = await child.done;
  const index = children.indexOf(child);
  if (index !== -1) children.splice(index, 1);
  if (result.error || result.code !== 0) throw new Error('FreeLLMAPI ' + action + ' failed. Check the gateway logs.');
}

export async function runWorkspace(args, signal) {
  const envFile = resolve(backend, '.env');
  if (!existsSync(envFile)) throw new Error('Missing backend/.env. Complete the existing MomentGrid configuration first.');
  const env = { ...parse(readFileSync(envFile)), ...process.env };
  const plan = workspacePlan(env, args);
  if (!existsSync(resolve(backend, 'node_modules/@prisma/client')) || !existsSync(resolve(frontend, 'node_modules/vite/bin/vite.js'))) {
    throw new Error('Install dependencies first: npm --prefix backend ci && npm --prefix frontend ci');
  }
  await availablePort(plan.port, 'Backend');
  await availablePort(5173, 'Frontend');
  const children = [];
  const gatewayCommands = [];
  let ownsGateway = false;
  let cancel;
  let appEnv = env;
  const stopped = new Promise(resolve => {
    cancel = () => resolve({ name: 'workspace', stopped: true });
    signal.addEventListener('abort', cancel, { once: true });
    if (signal.aborted) cancel();
  });
  try {
    if (signal.aborted) return;
    if (plan.gateway && existsSync(resolve(backend, '.env.freellmapi'))) {
      const running = await gatewayAlreadyRunning();
      if (signal.aborted) return;
      if (running) log('Reusing the existing FreeLLMAPI container.');
      else {
        await availablePort(3001, 'FreeLLMAPI');
        if (signal.aborted) return;
        ownsGateway = true;
        log('Starting the configured FreeLLMAPI container…');
        await Promise.race([runGatewayCommand('start', gatewayCommands), stopped]);
      }
      if (signal.aborted) return;
      await waitReady('http://127.0.0.1:3001/api/ping', () => true, signal);
      log('FreeLLMAPI HTTP health check passed; inference and billing were not tested.');
    } else if (plan.gateway) {
      log('FreeLLMAPI setup file is missing. Gateway skipped; run npm --prefix backend run freellmapi:setup only for a new gateway.');
    } else log('FreeLLMAPI not managed (disabled or using a different endpoint).');
    if (signal.aborted) return;
    if (plan.ollama) {
      await availablePort(plan.ollama.port, 'Ollama');
      if (signal.aborted) return;
      const daemon = launch('ollama', plan.ollama.binary, ['serve'], { cwd: backend, env: plan.ollama.daemonEnv });
      children.push(daemon);
      await waitReady(plan.ollama.url + '/api/version', async response => typeof (await response.json()).version === 'string', signal, children);
      if (signal.aborted) return;
      appEnv = plan.ollama.appEnv;
      log('Private Ollama runtime ready; no models downloaded.');
    }
    const api = launch('backend', process.execPath, ['--watch', 'src/server.js'], { cwd: backend, env: appEnv });
    children.push(api);
    await waitReady('http://127.0.0.1:' + plan.port + '/api/health', async response => (await response.json()).service === 'momentgrid-backend', signal, children);
    if (signal.aborted) return;
    log('Backend HTTP health check passed.');
    children.push(launch('worker', process.execPath, ['src/workers/start-media-worker.js'], { cwd: backend, env: appEnv }));
    children.push(launch('frontend', process.execPath, ['node_modules/vite/bin/vite.js', '--strictPort', '--port', '5173'], { cwd: frontend, env: { ...process.env, MOMENTGRID_BACKEND_PORT: String(plan.port) } }));
    await waitReady('http://localhost:5173/', () => true, signal, children);
    if (signal.aborted) return;
    log('Frontend and backend HTTP checks passed. Check worker logs and Connections for heartbeat. Press Ctrl+C to stop the workspace.');
    const result = await Promise.race([...children.map(child => child.done), stopped]);
    if (!result.stopped) throw new Error(result.name + ' stopped unexpectedly. Check its labelled logs.');
  } finally {
    signal.removeEventListener('abort', cancel);
    log('Stopping workspace-owned services…');
    await stopChildren(children);
    await stopChildren([...gatewayCommands], 5000);
    if (ownsGateway) await runGatewayCommand('stop', []);
    log('Workspace stopped. Existing external services and gateway data were preserved.');
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const controller = new AbortController();
  const shutdown = () => controller.abort();
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  try { await runWorkspace(process.argv.slice(2), controller.signal); }
  catch (error) { console.error('[workspace] ' + error.message); process.exitCode = 1; }
  finally {
    process.removeListener('SIGINT', shutdown);
    process.removeListener('SIGTERM', shutdown);
  }
}
