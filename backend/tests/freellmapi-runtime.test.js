import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { ensureGatewaySecret, composeArguments, checkGateway } from '../scripts/freellmapi.js';

test('gateway setup creates a private encryption key once and preserves it', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mg-gateway-'));
  try {
    const path = join(dir, '.env.freellmapi');
    assert.equal(ensureGatewaySecret(path), true);
    const original = readFileSync(path, 'utf8');
    assert.match(original, /^FREELLMAPI_STORAGE_KEY=[a-f0-9]{64}\n$/);
    if (process.platform !== 'win32') assert.equal(statSync(path).mode & 0o777, 0o600);
    assert.equal(ensureGatewaySecret(path), false);
    assert.equal(readFileSync(path, 'utf8'), original);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('lifecycle commands use a dedicated Compose project and cannot delete volumes', () => {
  const args = composeArguments('start', '/backend');
  assert.deepEqual(args.slice(0, 7), ['compose', '--project-name', 'momentgrid-freellmapi', '--env-file', '/backend/.env.freellmapi', '-f', '/backend/compose.freellmapi.yml']);
  assert.ok(args.includes('--wait'));
  assert.equal(composeArguments('stop').at(-1), 'stop');
  assert.throws(() => composeArguments('down'));
  assert.throws(() => composeArguments('constructor'));
});

const valid = {
  FREELLMAPI_BASE_URL: 'http://127.0.0.1:3001',
  FREELLMAPI_API_KEY: 'test-key',
  FREELLMAPI_FREE_ONLY_CONFIRMED: 'true',
  FREELLMAPI_FREE_ONLY_CONFIRMED_ON: new Date().toISOString().slice(0, 10),
  FREELLMAPI_ALLOWED_MODELS: 'groq:openai/gpt-oss-20b,auto,openrouter:example:free'
};

test('gateway check explains missing configuration without contacting any service', async () => {
  const result = await checkGateway({}, () => assert.fail('unexpected network request'));
  assert.equal(result.ready, false);
  for (const text of ['FREELLMAPI_BASE_URL', 'unified API key', 'current UTC day', 'FREELLMAPI_ALLOWED_MODELS']) assert.ok(result.message.includes(text));
  const stale = await checkGateway({ ...valid, FREELLMAPI_FREE_ONLY_CONFIRMED_ON: '2000-01-01' }, () => assert.fail('unexpected network request'));
  assert.equal(stale.ready, false);
});

test('gateway diagnostic lists only ready, explicitly permitted qualified models without inference', async () => {
  let calls = 0;
  const result = await checkGateway(valid, async (url, options) => {
    calls++;
    assert.equal(url, 'http://127.0.0.1:3001/v1/models?execution_status=ready&provider_qualified=true');
    assert.equal(options.method, 'GET');
    assert.equal(options.headers.Authorization, 'Bearer test-key');
    return Response.json({ data: [
      { id: 'groq:openai/gpt-oss-20b', execution_status: 'ready' },
      { id: 'groq:openai/gpt-oss-120b', execution_status: 'ready' },
      { id: 'openrouter:example:free', execution_status: 'ready' },
      { id: 'auto', execution_status: 'ready' },
      { id: 'fusion', execution_status: 'ready' }
    ] });
  });
  assert.equal(calls, 1);
  assert.equal(result.ready, true);
  assert.deepEqual(result.models, ['groq:openai/gpt-oss-20b']);
  const empty = await checkGateway(valid, async () => Response.json({ data: [{ id: 'groq:openai/gpt-oss-20b', execution_status: 'exhausted' }] }));
  assert.equal(empty.ready, false);
  assert.deepEqual(empty.models, []);
});

test('gateway diagnostic fails closed when credentials or connection fail', async () => {
  await assert.rejects(checkGateway(valid, async () => new Response('', { status: 401 })), /Provider denied access/);
  await assert.rejects(checkGateway(valid, async () => { throw new Error('connection refused'); }), /Provider unavailable/);
});

test('managed disabled configuration cannot fall back to an environment gateway key', async () => {
  const db = { aiProviderConfiguration: { findMany: async () => [{ id: 'freellmapi', mode: 'disabled', confirmedOn: null }] } };
  const env = { ...valid, AI_PROVIDER_CONFIG_ENABLED: 'true', AI_PROVIDER_CONFIG_KEY: Buffer.alloc(32).toString('base64') };
  const result = await checkGateway(env, () => assert.fail('unexpected network request'), db);
  assert.equal(result.ready, false);
  assert.match(result.message, /unified API key/);
});

test('gateway check works against a private HTTP mock and never posts a prompt', async () => {
  const requests = [];
  const server = createServer((req, res) => {
    requests.push({ method: req.method, path: req.url, auth: req.headers.authorization });
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ data: [{ id: 'groq:openai/gpt-oss-20b', execution_status: 'ready' }] }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const result = await checkGateway({ ...valid, FREELLMAPI_BASE_URL: 'http://127.0.0.1:' + server.address().port });
    assert.equal(result.ready, true);
    assert.deepEqual(requests, [{ method: 'GET', path: '/v1/models?execution_status=ready&provider_qualified=true', auth: 'Bearer test-key' }]);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
