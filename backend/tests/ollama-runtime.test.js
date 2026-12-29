import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ollamaRuntimeConfig, runWithOllama } from '../scripts/ollama-runtime.js';

async function freePort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

test('managed Ollama is private and cloud-disabled without leaking web-service credentials', () => {
  const config = ollamaRuntimeConfig({
    PATH: '/usr/bin', HOME: '/home/example', OLLAMA_MODELS: '/models',
    OLLAMA_MANAGED_PORT: '12345', OLLAMA_HOST: '0.0.0.0:11434',
    OLLAMA_NO_CLOUD: '0', OLLAMA_BASE_URL: 'https://external.example',
    GEMINI_API_KEY: 'fixture-secret', DATABASE_URL: 'fixture-database', JWT_SECRET: 'fixture-jwt'
  });
  assert.equal(config.url, 'http://127.0.0.1:12345');
  assert.equal(config.daemonEnv.OLLAMA_HOST, '127.0.0.1:12345');
  assert.equal(config.daemonEnv.OLLAMA_NO_CLOUD, '1');
  assert.equal(config.daemonEnv.OLLAMA_NUM_PARALLEL, '1');
  assert.equal(config.daemonEnv.OLLAMA_MAX_LOADED_MODELS, '1');
  assert.equal(config.daemonEnv.OLLAMA_MODELS, '/models');
  assert.ok(!Object.hasOwn(config.daemonEnv, 'GEMINI_API_KEY'));
  assert.ok(!Object.hasOwn(config.daemonEnv, 'DATABASE_URL'));
  assert.ok(!Object.hasOwn(config.daemonEnv, 'JWT_SECRET'));
  assert.equal(config.appEnv.GEMINI_API_KEY, 'fixture-secret');
  assert.equal(config.appEnv.OLLAMA_LOCAL_ONLY, 'true');
  for (const port of ['0', 'abc', '65536', '11434.5', '5000']) {
    assert.throws(() => ollamaRuntimeConfig({ OLLAMA_MANAGED_PORT: port }));
  }
});

test('managed launcher rejects another process on its port instead of reusing it', async () => {
  const occupied = createServer();
  await new Promise(resolve => occupied.listen(0, '127.0.0.1', resolve));
  try {
    await assert.rejects(runWithOllama('unused.js', { env: { OLLAMA_MANAGED_PORT: String(occupied.address().port) } }), /already in use/);
  } finally { await new Promise(resolve => occupied.close(resolve)); }
});

test('launcher waits for local runtime, starts Node and stops Ollama with the app', { skip: process.platform === 'win32' }, async () => {
  const folder = await mkdtemp(join(tmpdir(), 'mg-ollama-runtime-'));
  const port = await freePort();
  const daemon = join(folder, 'fake-ollama');
  const app = join(folder, 'fake-app.mjs');
  // Stub the executable, not the supervision logic. No real model or external calls.
  await writeFile(daemon, `#!${process.execPath}
const http = require('node:http');
if (process.argv[2] !== 'serve' || process.env.OLLAMA_NO_CLOUD !== '1' || process.env.GEMINI_API_KEY) process.exit(2);
const port = Number(process.env.OLLAMA_HOST.split(':').at(-1));
const server = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({version:'fixture'}));
});
server.listen(port, '127.0.0.1');
process.on('SIGTERM', () => server.close(() => process.exit(0)));
`, { mode: 0o700 });
  await writeFile(app, `import assert from 'node:assert/strict';
assert.equal(process.env.OLLAMA_BASE_URL, 'http://127.0.0.1:${port}');
assert.equal(process.env.OLLAMA_LOCAL_ONLY, 'true');
assert.equal(process.env.GEMINI_API_KEY, 'fixture-credential');
assert.equal((await (await fetch(process.env.OLLAMA_BASE_URL + '/api/version')).json()).version, 'fixture');
`);
  try {
    const env = { ...process.env, OLLAMA_BINARY: daemon, OLLAMA_MANAGED_PORT: String(port), GEMINI_API_KEY: 'fixture-credential' };
    assert.equal(await runWithOllama(app, { env }), 0);
    const probe = createServer();
    await new Promise((resolve, reject) => {
      probe.once('error', reject);
      probe.listen(port, '127.0.0.1', resolve);
    });
    await new Promise(resolve => probe.close(resolve));
  } finally { await rm(folder, { recursive: true, force: true }); }
});

test('launcher fails closed if Ollama executable is missing', async () => {
  const env = { ...process.env, OLLAMA_BINARY: '/nonexistent/momentgrid-ollama', OLLAMA_MANAGED_PORT: String(await freePort()) };
  await assert.rejects(runWithOllama('unused.js', { env }), /did not become ready/);
});
