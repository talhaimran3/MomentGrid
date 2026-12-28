import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { aiProviders, createAIService } from '../src/services/ai.js';

const ok = value => Response.json(value);
const textModel = (id, pricing = { prompt: '0', completion: '0' }) => ({
  id, pricing, architecture: { input_modalities: ['text'], output_modalities: ['text'] }
});

test('configuration is fail-closed and never returns credentials', async () => {
  const env = { GEMINI_API_KEY: 'secret-key', GROQ_API_KEY: 'secret-key', OPENAI_API_KEY: 'secret-key', OLLAMA_BASE_URL: 'https://external.example', OLLAMA_LOCAL_ONLY: 'true' };
  assert.ok(aiProviders(env).every(provider => !provider.ready));
  assert.ok(!JSON.stringify(aiProviders(env)).includes('secret-key'));
  const service = createAIService(env, () => assert.fail('Unexpected provider call'));
  for (const id of ['gemini', 'groq', 'openai', 'ollama', 'unknown']) await assert.rejects(service.listModels(id));
});

test('OpenRouter accepts only zero-priced text free variants and blocks fallback', async () => {
  const calls = [];
  const service = createAIService({ OPENROUTER_API_KEY: 'test-key' }, async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith('/models')) return ok({ data: [
      textModel('company/model:free'), textModel('company/paid'), textModel('company/expensive:free', { prompt: '0.1', completion: '0' }),
      textModel('company/addon:free', { prompt: '0', completion: '0', request: '0.01' }),
      textModel('company/missing:free', { prompt: '0' }),
      { id: 'company/image:free', pricing: { prompt: '0', completion: '0' }, architecture: { input_modalities: ['text'], output_modalities: ['image'] } }
    ] });
    return ok({ choices: [{ message: { content: 'READY' } }] });
  });
  assert.deepEqual((await service.listModels('openrouter')).map(m => m.id), ['company/model:free']);
  await assert.rejects(service.generateText('openrouter', 'company/paid', 'test'), /not in the permitted/);
  assert.equal(calls.filter(c => c.options.method === 'POST').length, 0);
  assert.equal(await service.generateText('openrouter', 'company/model:free', 'test'), 'READY');
  const body = JSON.parse(calls.at(-1).options.body);
  assert.deepEqual(body.provider, { allow_fallbacks: false, max_price: { prompt: 0, completion: 0, request: 0, image: 0 } });
  assert.equal(body.model, 'company/model:free');
  assert.equal(body.max_tokens, 256);
  assert.deepEqual(body.plugins, []);
  assert.equal(calls.at(-1).options.redirect, 'error');
});

test('Gemini and Groq require confirmed free accounts and restrict model catalogs', async () => {
  const calls = [];
  const service = createAIService({
    GEMINI_API_KEY: 'test', GEMINI_FREE_TIER_CONFIRMED: 'true', GROQ_API_KEY: 'test', GROQ_FREE_TIER_CONFIRMED: 'true'
  }, async (url, options) => {
    calls.push({ url, options });
    if (url.includes('googleapis') && options.method === 'GET') return ok({ models: [
      { name: 'models/gemini-3.1-flash-lite', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-4-carbon', supportedGenerationMethods: ['generateContent'] }
    ] });
    if (url.includes('googleapis')) return ok({ candidates: [{ content: { parts: [{ thought: true, text: 'hidden' }, { text: 'READY' }] } }] });
    if (options.method === 'GET') return ok({ data: [{ id: 'openai/gpt-oss-120b' }, { id: 'whisper-large-v3' }] });
    return ok({ choices: [{ message: { content: 'READY' } }] });
  });
  assert.deepEqual((await service.listModels('gemini')).map(m => m.id), ['gemini-3.1-flash-lite']);
  assert.deepEqual((await service.listModels('groq')).map(m => m.id), ['openai/gpt-oss-120b']);
  assert.equal(await service.generateText('gemini', 'gemini-3.1-flash-lite', 'test'), 'READY');
  assert.equal(await service.generateText('groq', 'openai/gpt-oss-120b', 'test'), 'READY');
  assert.equal(calls.filter(c => c.options.method === 'POST').length, 2);
  assert.ok(calls.every(c => !c.url.includes('key=test')));
});

test('Ollama accepts installed local models only; no automatic downloads', async () => {
  const service = createAIService({ OLLAMA_BASE_URL: 'http://127.0.0.1:11434', OLLAMA_LOCAL_ONLY: 'true' }, async (url, options) => {
    if (url.endsWith('/api/tags')) return ok({ models: [
      { name: 'qwen:8b', digest: 'abc' }, { name: 'qwen:cloud', digest: 'abc' },
      { name: 'remote:latest', digest: 'abc', remote_host: 'https://remote.example' },
      { name: 'not-installed' }
    ] });
    assert.equal(url, 'http://127.0.0.1:11434/api/chat');
    assert.equal(JSON.parse(options.body).model, 'qwen:8b');
    return ok({ message: { content: 'READY' } });
  });
  assert.deepEqual((await service.listModels('ollama')).map(m => m.id), ['qwen:8b']);
  assert.equal(await service.generateText('ollama', 'qwen:8b', 'test'), 'READY');
  await assert.rejects(service.generateText('ollama', 'qwen:cloud', 'test'));
});

test('provider errors are sanitized, quota errors do not retry', async () => {
  let calls = 0;
  const service = createAIService({ OPENROUTER_API_KEY: 'secret-key' }, async () => {
    calls++;
    return Response.json({ error: 'secret-key' }, { status: 429 });
  });
  await assert.rejects(service.listModels('openrouter'), error => error.status === 429 && !error.message.includes('secret-key'));
  assert.equal(calls, 1);
});

test('AI endpoints require auth and a session-bound test token', async () => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-long-enough-for-momentgrid-auth';
  const session = jwt.sign({ sub: 'owner', email: 'talhatlh3@gmail.com' }, process.env.JWT_SECRET, { issuer: 'momentgrid', audience: 'momentgrid-app' });
  const server = createApp().listen(0, '127.0.0.1');
  try {
    await new Promise(resolve => server.once('listening', resolve));
    const url = 'http://127.0.0.1:' + server.address().port + '/api/ai';
    const cookie = { Cookie: 'mg_session=' + session };
    assert.equal((await fetch(url + '/providers')).status, 401);
    assert.equal((await fetch(url + '/models?provider=openai')).status, 401);
    const data = await (await fetch(url + '/providers', { headers: cookie })).json();
    assert.equal(data.providers.find(p => p.id === 'openai').ready, false);
    const body = JSON.stringify({ provider: 'openai', model: 'paid' });
    const headers = { ...cookie, 'Content-Type': 'application/json' };
    assert.equal((await fetch(url + '/test', { method: 'POST', headers, body })).status, 403);
    assert.equal((await fetch(url + '/test', { method: 'POST', headers: { ...headers, 'X-MomentGrid-AI': data.csrfToken }, body })).status, 409);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  }
});
