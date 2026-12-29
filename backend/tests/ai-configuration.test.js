import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import { createAIRouter } from '../src/routes/ai.routes.js';
import { aiProviders, createAIService } from '../src/services/ai.js';
import { getAIConfiguration, resolveAIEnvironment, updateAIConfiguration } from '../src/services/ai-configuration.js';

const makeEnv = () => ({
  AI_PROVIDER_CONFIG_ENABLED: 'true', AI_PROVIDER_CONFIG_KEY: randomBytes(32).toString('base64'),
  GEMINI_API_KEY: 'fixture-environment-key'
});
const fakeDb = () => {
  const records = new Map();
  return {
    records,
    aiProviderConfiguration: {
      async findMany({ where } = {}) {
        return [...records.values()].filter(row => !where?.id || (typeof where.id === 'string' ? row.id === where.id : where.id.in.includes(row.id))).map(row => ({ ...row }));
      },
      async create({ data }) {
        if (records.has(data.id)) throw Object.assign(new Error(), { code: 'P2002' });
        records.set(data.id, { ...data });
      },
      async updateMany({ where, data }) {
        const row = records.get(where.id);
        if (!row || row.revision !== where.revision) return { count: 0 };
        records.set(where.id, { ...row, ...data }); return { count: 1 };
      }
    }
  };
};
const gemini = data => data.providers.find(item => item.id === 'gemini');
const isReady = env => aiProviders(env).find(p => p.id === 'gemini').ready;

test('environment-only installs need no database and never expose key values', async () => {
  const env = { GEMINI_API_KEY: 'fixture-key', GEMINI_FREE_TIER_CONFIRMED: 'true', GEMINI_FREE_TIER_CONFIRMED_ON: new Date().toISOString().slice(0, 10) };
  assert.equal(await resolveAIEnvironment(env, {}), env);
  const configuration = await getAIConfiguration(env, {});
  assert.equal(configuration.managed, false);
  assert.equal(gemini(configuration).confirmed, true);
  assert.equal(JSON.stringify(configuration).includes(env.GEMINI_API_KEY), false);
});

test('encrypted credentials, credential-bound confirmations, disable and environment recovery', async () => {
  const env = makeEnv(), db = fakeDb();
  let configuration = await getAIConfiguration(env, db);
  assert.equal(gemini(configuration).hasCredential, true);
  assert.equal(gemini(configuration).source, 'environment');
  configuration = await updateAIConfiguration('gemini', { action: 'confirm', confirmFree: true, revision: null }, env, db);
  assert.ok(isReady(await resolveAIEnvironment(env, db)));
  assert.equal(isReady(await resolveAIEnvironment({ ...env, GEMINI_API_KEY: 'changed' }, db)), false);
  const revision = gemini(configuration).revision;
  configuration = await updateAIConfiguration('gemini', { action: 'save', apiKey: 'fixture-new-key', revision }, env, db);
  assert.equal(gemini(configuration).confirmed, false);
  assert.equal(gemini(configuration).source, 'stored');
  assert.ok(!JSON.stringify(configuration).includes('fixture-new-key'));
  assert.ok(!JSON.stringify(db.records.get('gemini')).includes('fixture-new-key'));
  assert.ok(!isReady(await resolveAIEnvironment(env, db)));
  await assert.rejects(updateAIConfiguration('gemini', { action: 'confirm', confirmFree: true, revision }, env, db), /changed/);
  configuration = await updateAIConfiguration('gemini', { action: 'confirm', confirmFree: true, revision: gemini(configuration).revision }, env, db);
  assert.ok(isReady(await resolveAIEnvironment(env, db)));
  assert.equal((await resolveAIEnvironment(env, db)).GEMINI_API_KEY, 'fixture-new-key');
  db.records.get('gemini').confirmedOn = '2000-01-01';
  assert.equal(isReady(await resolveAIEnvironment(env, db)), false);
  configuration = await updateAIConfiguration('gemini', { action: 'disable', revision: gemini(configuration).revision }, env, db);
  assert.equal((await resolveAIEnvironment(env, db)).GEMINI_API_KEY, '');
  assert.equal(db.records.get('gemini').encryptedKey, null);
  assert.equal(gemini(configuration).hasEnvironmentCredential, true);
  configuration = await updateAIConfiguration('gemini', { action: 'use-environment', revision: gemini(configuration).revision }, env, db);
  assert.equal(gemini(configuration).source, 'environment');
  assert.equal(gemini(configuration).confirmed, false);
  assert.equal(env.GEMINI_API_KEY, 'fixture-environment-key');
});

test('managed configuration fails closed on bad encryption key, tampering and unavailable database', async () => {
  const env = makeEnv(), db = fakeDb();
  await assert.rejects(updateAIConfiguration('openai', { action: 'save', apiKey: 'fixture', revision: null }, env, db), /does not support/);
  await assert.rejects(updateAIConfiguration('gemini', { action: 'save', apiKey: 'fixture', revision: null, confirmFree: true }, env, db), /separately/);
  await assert.rejects(updateAIConfiguration('gemini', { action: 'save', apiKey: 'fixture', revision: null, arbitrary: 'value' }, env, db), /Invalid/);
  await assert.rejects(updateAIConfiguration('gemini', { action: 'confirm', confirmFree: false, revision: null }, env, db), /Explicit/);
  await assert.rejects(resolveAIEnvironment({ ...env, AI_PROVIDER_CONFIG_KEY: '' }, db), /valid AI_PROVIDER_CONFIG_KEY/);
  await assert.rejects(resolveAIEnvironment(env, {}), /storage unavailable/);
  await updateAIConfiguration('gemini', { action: 'save', apiKey: 'fixture', revision: null }, env, db);
  await assert.rejects(resolveAIEnvironment({ ...env, AI_PROVIDER_CONFIG_KEY: randomBytes(32).toString('base64') }, db), /cannot be decrypted/);
  const row = db.records.get('gemini');
  db.records.set('groq', { ...row, id: 'groq' });
  await assert.rejects(resolveAIEnvironment(env, db, 'groq'), /cannot be decrypted/);
});

test('long-running service uses new managed credentials and blocks disabled or expired access', async () => {
  const env = makeEnv(), db = fakeDb();
  const calls = [];
  const ai = createAIService(env, async (url, options) => {
    calls.push(options.headers['x-goog-api-key']);
    return Response.json(url.endsWith('1000') ? { models: [{ name: 'models/gemini-3.1-flash-lite', supportedGenerationMethods: ['generateContent'] }] } : { candidates: [{ content: { parts: [{ text: 'READY' }] } }] });
  }, db);
  await assert.rejects(ai.listModels('gemini'), /Missing configuration/);
  let config = await updateAIConfiguration('gemini', { action: 'save', apiKey: 'fixture-stored-key', revision: null }, env, db);
  config = await updateAIConfiguration('gemini', { action: 'confirm', confirmFree: true, revision: gemini(config).revision }, env, db);
  assert.equal(await ai.generateText('gemini', 'gemini-3.1-flash-lite', 'test'), 'READY');
  assert.deepEqual(calls, ['fixture-stored-key', 'fixture-stored-key']);
  await updateAIConfiguration('gemini', { action: 'disable', revision: gemini(config).revision }, env, db);
  await assert.rejects(ai.generateText('gemini', 'gemini-3.1-flash-lite', 'test'), /Missing configuration/);
  assert.equal(calls.length, 2);
});

test('configuration routes require authentication and session-bound CSRF, do not return secrets', async () => {
  const old = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'fixture-jwt-secret-long-enough-for-tests';
  const env = makeEnv(), db = fakeDb();
  const app = express(); app.use(express.json()); app.use('/api/ai', createAIRouter(env, undefined, db));
  const server = app.listen(0, '127.0.0.1');
  const session = nonce => jwt.sign({ sub: 'owner', email: 'talhatlh3@gmail.com', nonce }, process.env.JWT_SECRET, { issuer: 'momentgrid', audience: 'momentgrid-app' });
  try {
    await new Promise(resolve => server.once('listening', resolve));
    const url = 'http://127.0.0.1:' + server.address().port + '/api/ai/configuration';
    const cookie = { Cookie: 'mg_session=' + session('one') };
    const first = await fetch(url, { headers: cookie });
    assert.equal(first.status, 200);
    assert.equal(first.headers.get('cache-control'), 'no-store');
    const config = await first.json();
    const headers = { ...cookie, 'Content-Type': 'application/json' };
    const body = JSON.stringify({ action: 'save', apiKey: 'fixture-route-secret', revision: null });
    const post = h => fetch(url + '/gemini', { method: 'POST', headers: h, body });
    assert.equal((await fetch(url)).status, 401);
    assert.equal((await post({ 'Content-Type': 'application/json' })).status, 401);
    assert.equal((await post(headers)).status, 403);
    assert.equal((await post({ ...headers, Cookie: 'mg_session=' + session('two'), 'X-MomentGrid-AI': config.csrfToken })).status, 403);
    const result = await post({ ...headers, 'X-MomentGrid-AI': config.csrfToken });
    assert.equal(result.status, 200);
    const raw = await result.text();
    assert.ok(!raw.includes('fixture-route-secret') && !raw.includes(env.GEMINI_API_KEY));
    assert.equal(gemini(JSON.parse(raw)).source, 'stored');
    assert.equal((await post({ ...headers, 'X-MomentGrid-AI': config.csrfToken })).status, 409);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (old === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = old;
  }
});
