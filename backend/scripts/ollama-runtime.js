import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

export function ollamaRuntimeConfig(env = process.env) {
  const port = Number(env.OLLAMA_MANAGED_PORT || 11434);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('OLLAMA_MANAGED_PORT must be an integer from 1024 to 65535.');
  if (port === Number(env.PORT || 5000)) throw new Error('Ollama and the web service need different ports.');
  const host = '127.0.0.1:' + port;
  // Do not pass database, Redis, cloud or other provider credentials to Ollama.
  const daemonEnv = {};
  for (const name of ['PATH', 'HOME', 'USER', 'LOGNAME', 'TMPDIR', 'TEMP', 'SYSTEMROOT', 'LD_LIBRARY_PATH', 'CUDA_VISIBLE_DEVICES', 'ROCR_VISIBLE_DEVICES', 'HIP_VISIBLE_DEVICES', 'OLLAMA_MODELS']) {
    if (env[name] !== undefined) daemonEnv[name] = env[name];
  }
  Object.assign(daemonEnv, {
    OLLAMA_HOST: host,
    OLLAMA_NO_CLOUD: '1',
    OLLAMA_NUM_PARALLEL: '1',
    OLLAMA_MAX_LOADED_MODELS: '1',
    OLLAMA_KEEP_ALIVE: '0'
  });
  return {
    port,
    binary: env.OLLAMA_BINARY || 'ollama',
    url: 'http://' + host,
    daemonEnv,
    appEnv: { ...env, OLLAMA_BASE_URL: 'http://' + host, OLLAMA_LOCAL_ONLY: 'true' }
  };
}

function assertPortAvailable(port) {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', () => reject(new Error('Managed Ollama port is already in use. Stop the other instance or choose a different OLLAMA_MANAGED_PORT.')));
    probe.listen(port, '127.0.0.1', () => probe.close(error => error ? reject(error) : resolve()));
  });
}

function launch(command, args, env) {
  const grouped = process.platform !== 'win32';
  const child = spawn(command, args, { env, stdio: 'inherit', detached: grouped, shell: false });
  let ended = false;
  const done = new Promise(resolve => {
    child.once('error', error => { ended = true; resolve({ error }); });
    child.once('exit', (code, signal) => { ended = true; resolve({ code, signal }); });
  });
  function signal(name) {
    if (!child.pid) return;
    try {
      // Stop the Ollama runner processes as well as the daemon.
      if (grouped) process.kill(-child.pid, name);
      else if (!ended) child.kill(name);
    } catch (error) {
      if (error.code !== 'ESRCH') throw error;
    }
  }
  return { done, exited: () => ended, signal };
}

async function waitReady(url, daemon, signal) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline && !signal.aborted && !daemon.exited()) {
    try {
      const response = await fetch(url + '/api/version', { redirect: 'error', signal: AbortSignal.timeout(1000) });
      if (response.ok && typeof (await response.json()).version === 'string' && !daemon.exited() && !signal.aborted) return;
    } catch { /* The local daemon may still be starting. */ }
    await delay(250);
  }
  throw new Error('Ollama did not become ready. Check the binary, model directory, port and host resources.');
}

async function stop(processes) {
  const children = processes.filter(Boolean);
  for (const child of children) child.signal('SIGTERM');
  await Promise.race([Promise.all(children.map(child => child.done)), delay(5000, undefined, { ref: false })]);
  for (const child of children) {
    if (!child.exited()) child.signal('SIGKILL');
  }
}

// The launcher owns only its own children. No downloads, shell commands, or public ports.
export async function runWithOllama(entry, { env = process.env, signal = new AbortController().signal } = {}) {
  const config = ollamaRuntimeConfig(env);
  let daemon;
  let app;
  let cancel;
  try {
    if (signal.aborted) return 0;
    await assertPortAvailable(config.port);
    if (signal.aborted) return 0;
    daemon = launch(config.binary, ['serve'], config.daemonEnv);
    await waitReady(config.url, daemon, signal);
    if (signal.aborted) return 0;
    console.log('Managed Ollama ready on private loopback; starting MomentGrid.');
    app = launch(process.execPath, [entry], config.appEnv);
    const stopped = new Promise(resolve => {
      cancel = () => resolve({ source: 'signal' });
      signal.addEventListener('abort', cancel, { once: true });
      if (signal.aborted) cancel();
    });
    const result = await Promise.race([
      app.done.then(value => ({ source: 'app', ...value })),
      daemon.done.then(value => ({ source: 'ollama', ...value })),
      stopped
    ]);
    if (result.source === 'signal') return 0;
    if (result.source === 'ollama') throw new Error('Ollama stopped unexpectedly; stopping the managed MomentGrid process.');
    if (result.error) throw new Error('Could not start the MomentGrid process.');
    return result.code ?? 1;
  } catch (error) {
    if (signal.aborted) return 0;
    throw error;
  } finally {
    if (cancel) signal.removeEventListener('abort', cancel);
    await stop([app, daemon]);
  }
}
