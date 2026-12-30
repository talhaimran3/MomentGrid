import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { workspacePlan, launch, stopChildren, waitReady } from '../scripts/start-workspace.js';

const signal = () => new AbortController().signal;
const url = 'http://127.0.0.1:3001';

test('default launcher manages only the existing local gateway and no Ollama or GPU worker', () => {
  assert.deepEqual(workspacePlan({ FREELLMAPI_BASE_URL: url }), { port: 5000, gateway: true, ollama: null });
  assert.equal(workspacePlan({ FREELLMAPI_BASE_URL: url }, ['--no-gateway']).gateway, false);
  for (const other of ['', 'https://example.com:3001', 'http://127.0.0.1:3002', 'http://[::1]:3001', 'http://localhost:3001/?token=secret', 'http://name:pass@localhost:3001']) {
    assert.equal(workspacePlan({ FREELLMAPI_BASE_URL: other }).gateway, false);
  }
  assert.equal(workspacePlan({ FREELLMAPI_BASE_URL: 'http://localhost:3001/v1' }).gateway, true);
  assert.equal(workspacePlan({ PORT: '5002' }).port, 5002);
  for (const port of ['5173', '3001', '99999', 'bad']) assert.throws(() => workspacePlan({ PORT: port }));
  assert.throws(() => workspacePlan({}, ['--unknown']));
});

test('optional Ollama is a single private runtime with no cloud or leaked credentials', () => {
  const plan = workspacePlan({ GEMINI_API_KEY: 'fixture-secret', OLLAMA_MANAGED_PORT: '11435' }, ['--ollama']);
  assert.equal(plan.ollama.url, 'http://127.0.0.1:11435');
  assert.equal(plan.ollama.daemonEnv.OLLAMA_NO_CLOUD, '1');
  assert.equal(plan.ollama.daemonEnv.GEMINI_API_KEY, undefined);
  assert.equal(plan.ollama.appEnv.OLLAMA_LOCAL_ONLY, 'true');
  assert.throws(() => workspacePlan({ OLLAMA_MANAGED_PORT: '5173' }, ['--ollama']));
});

async function freePort() {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function mockService(name, port) {
  const code = `const http = require('node:http'); const server = http.createServer((req,res) => res.end('ready')); server.listen(${port}, '127.0.0.1'); process.on('SIGTERM', () => server.close(() => process.exit(0)));`;
  return launch(name, process.execPath, ['-e', code]);
}

test('combined process supervisor waits on HTTP, stops its own children and preserves an unrelated service', async () => {
  const [apiPort, webPort, otherPort] = await Promise.all([freePort(), freePort(), freePort()]);
  const api = await mockService('mock-api', apiPort);
  const web = await mockService('mock-web', webPort);
  const other = await mockService('unrelated', otherPort);
  try {
    await Promise.all([[api, apiPort], [web, webPort], [other, otherPort]].map(([child, port]) =>
      waitReady('http://127.0.0.1:' + port, async response => await response.text() === 'ready', signal(), [child], 5000)));
    await stopChildren([api, web], 3000);
    assert.equal((await api.done).code, 0);
    assert.equal((await web.done).code, 0);
    assert.equal(other.exited(), false);
    assert.equal(await (await fetch('http://127.0.0.1:' + otherPort)).text(), 'ready');
  } finally { await stopChildren([api, web, other], 3000); }
});

test('startup reports an exited process and cancellation prevents waiting for a missing service', async () => {
  const child = launch('failed-service', process.execPath, ['-e', 'process.exit(7)']);
  assert.equal((await child.done).code, 7);
  const port = await freePort();
  await assert.rejects(waitReady('http://127.0.0.1:' + port, () => true, signal(), [child], 5000), /did not become ready/);
  const controller = new AbortController();
  controller.abort();
  await waitReady('http://127.0.0.1:' + port, () => assert.fail('unexpected fetch'), controller.signal);
});
