import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { aiProviders, createAIService } from '../src/services/ai.js';
const today = new Date().toISOString().slice(0, 10);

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
  const service = createAIService({ OPENROUTER_API_KEY: 'test-key', OPENROUTER_FREE_TIER_CONFIRMED: 'true', OPENROUTER_FREE_TIER_CONFIRMED_ON: today }, async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith('/key')) return ok({ data: { is_free_tier: true } });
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
    GEMINI_API_KEY: 'test', GEMINI_FREE_TIER_CONFIRMED: 'true', GEMINI_FREE_TIER_CONFIRMED_ON: today, GROQ_API_KEY: 'test', GROQ_FREE_TIER_CONFIRMED: 'true', GROQ_FREE_TIER_CONFIRMED_ON: today
  }, async (url, options) => {
    calls.push({ url, options });
    if (url.includes('googleapis') && options.method === 'GET') return ok({ models: [
      { name: 'models/gemini-3.1-flash-lite', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-4-carbon', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemma-4-31b-it', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemma-4-26b-a4b-it', supportedGenerationMethods: ['notSupported'] }
    ] });
    if (url.includes('googleapis')) return ok({ candidates: [{ content: { parts: [{ thought: true, text: 'hidden' }, { text: 'READY' }] } }] });
    if (options.method === 'GET') return ok({ data: [{ id: 'openai/gpt-oss-120b' }, { id: 'whisper-large-v3' }] });
    return ok({ choices: [{ message: { content: 'READY' } }] });
  });
  assert.deepEqual((await service.listModels('gemini')).map(m => m.id), ['gemini-3.1-flash-lite', 'gemma-4-31b-it']);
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
  const service = createAIService({ OPENROUTER_API_KEY: 'secret-key', OPENROUTER_FREE_TIER_CONFIRMED: 'true', OPENROUTER_FREE_TIER_CONFIRMED_ON: today }, async () => {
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
    assert.equal(data.providers[0].id, 'freellmapi');
    assert.ok(data.directory.length >= 45);
    assert.ok(data.directory.every(p => p.models.every(m => m.testable === false)));
    assert.equal(data.directory.find(p => p.id === 'cloudflare-ai').ready, false);
    assert.equal((await fetch(url + '/models?provider=cloudflare-ai', { headers: cookie })).status, 400);
    assert.ok(data.tasks.some(t => t.id === 'highlight' && t.kind === 'text'));
    assert.ok(data.tasks.some(t => t.id === 'video' && t.kind === 'video'));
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

test('FreeLLMAPI requires a local gateway and an explicit qualified allowlist', async () => {
  const env = {
    FREELLMAPI_BASE_URL: 'http://127.0.0.1:8080/v1',
    FREELLMAPI_API_KEY: 'test',
    FREELLMAPI_FREE_ONLY_CONFIRMED: 'true', FREELLMAPI_FREE_ONLY_CONFIRMED_ON: today,
    FREELLMAPI_ALLOWED_MODELS: 'groq:openai/gpt-oss-20b,auto,groq:auto,fusion'
  };
  const calls = [];
  const service = createAIService(env, async (url, options) => {
    calls.push({ url, options });
    if (options.method === 'GET') {
      assert.equal(url, 'http://127.0.0.1:8080/v1/models?execution_status=ready&provider_qualified=true');
      return ok({ data: [{ id: 'groq:openai/gpt-oss-20b', execution_status: 'ready' }, { id: 'auto' }, { id: 'groq:auto' }, { id: 'other:paid' }] });
    }
    assert.equal(url, 'http://127.0.0.1:8080/v1/chat/completions');
    assert.equal(JSON.parse(options.body).model, 'groq:openai/gpt-oss-20b');
    return ok({ choices: [{ message: { content: 'READY' } }] });
  });
  assert.deepEqual((await service.listModels('freellmapi')).map(m => m.id), ['groq:openai/gpt-oss-20b']);
  await assert.rejects(service.generateText('freellmapi', 'auto', 'test'));
  assert.equal(await service.generateText('freellmapi', 'groq:openai/gpt-oss-20b', 'test'), 'READY');
  assert.equal(calls.filter(c => c.options.method === 'POST').length, 1);
  for (const override of [
    { FREELLMAPI_BASE_URL: 'https://example.com/v1' },
    { FREELLMAPI_FREE_ONLY_CONFIRMED: 'false' },
    { FREELLMAPI_ALLOWED_MODELS: 'auto,groq:fusion' }
  ]) {
    assert.equal(aiProviders({ ...env, ...override }).find(p => p.id === 'freellmapi').ready, false);
  }
});

test('Requesty rejects unknown and nonzero-cost models', async () => {
  const service = createAIService({ REQUESTY_API_KEY: 'test', REQUESTY_FREE_TIER_CONFIRMED: 'true', REQUESTY_FREE_TIER_CONFIRMED_ON: today }, async (url, options) => {
    if (options.method === 'GET') return ok({ data: [
      { id: 'google/gemma-4-31b-it', input_price: 0, output_price: 0 },
      { id: 'nvidia/nemotron-3-ultra-550b-a55b', input_price: 0, output_price: 1 },
      { id: 'nvidia/nemotron-3.5-lightning-30b-a3b', input_price: 0 },
      { id: 'unknown', input_price: 0, output_price: 0 }
    ] });
    assert.equal(url, 'https://router.requesty.ai/v1/chat/completions');
    assert.equal(JSON.parse(options.body).model, 'google/gemma-4-31b-it');
    return ok({ choices: [{ message: { content: 'READY' } }] });
  });
  assert.deepEqual((await service.listModels('requesty')).map(m => m.id), ['google/gemma-4-31b-it']);
  assert.equal(await service.generateText('requesty', 'google/gemma-4-31b-it', 'test'), 'READY');
  await assert.rejects(service.generateText('requesty', 'unknown', 'test'));
});

test('Agnes separates media catalog selection from text inference', async () => {
  const service = createAIService({ AGNES_API_KEY: 'test', AGNES_FREE_TIER_CONFIRMED: 'true', AGNES_FREE_TIER_CONFIRMED_ON: today }, async (url, options) => {
    if (options.method === 'GET') return ok({ data: [
      { id: 'agnes-3.0-flash' }, { id: 'agnes-image-2.5-flash' },
      { id: 'agnes-video-2.5-flash' }, { id: 'paid' }
    ] });
    assert.equal(JSON.parse(options.body).model, 'agnes-3.0-flash');
    return ok({ choices: [{ message: { content: 'READY' } }] });
  });
  assert.deepEqual((await service.listModels('agnes', 'image')).map(m => m.id), ['agnes-image-2.5-flash']);
  assert.deepEqual((await service.listModels('agnes', 'video')).map(m => m.id), ['agnes-video-2.5-flash']);
  assert.equal(await service.generateText('agnes', 'agnes-3.0-flash', 'test'), 'READY');
  await assert.rejects(service.generateText('agnes', 'agnes-video-2.5-flash', 'test'));
});

test('NVIDIA uses explicit prototype candidates and rejects other capabilities', async () => {
  const service = createAIService({ NVIDIA_API_KEY: 'test', NVIDIA_FREE_TIER_CONFIRMED: 'true', NVIDIA_FREE_TIER_CONFIRMED_ON: today }, async (url, options) => {
    assert.equal(url, 'https://integrate.api.nvidia.com/v1/chat/completions');
    assert.equal(JSON.parse(options.body).model, 'nvidia/nemotron-3.5-lightning-30b-a3b');
    return ok({ choices: [{ message: { content: 'READY' } }] });
  });
  assert.ok((await service.listModels('nvidia')).some(m => m.id === 'nvidia/nemotron-3.5-lightning-30b-a3b'));
  await assert.rejects(service.listModels('nvidia', 'image'), /does not support/);
  await assert.rejects(service.generateText('nvidia', 'unknown', 'test'));
  assert.equal(await service.generateText('nvidia', 'nvidia/nemotron-3.5-lightning-30b-a3b', 'test'), 'READY');
});

test('FreeLLMAPI permits only exact AI Horde text IDs and filters unavailable models', async () => {
  const ids = [
    'aihorde:Qwen/Qwen3.8-Flash-Next',
    'aihorde:koboldcpp/Qwen/Qwen3.8-27B',
    'aihorde:lmstudio/Qwen3.6-35B-A3B',
    'aihorde:koboldcpp/Qwen3-14B',
    'aihorde:koboldcpp/Qwen2.5-Coder-3B-Instruct',
    'aihorde:koboldcpp/Phi-3.5-mini-instruct',
    'aihorde:koboldcpp/gemma-3-4b-it-Q4_K_M',
    'aihorde:koboldcpp/Llama-3.2-3B-Instruct',
    'aihorde:koboldcpp/Qwen3-1.7B'
  ];
  const env = {
    FREELLMAPI_BASE_URL: 'http://127.0.0.1:3001/v1',
    FREELLMAPI_API_KEY: 'test-key',
    FREELLMAPI_FREE_ONLY_CONFIRMED: 'true',
    FREELLMAPI_FREE_ONLY_CONFIRMED_ON: today,
    FREELLMAPI_ALLOWED_MODELS: [...ids, 'ovh:DeepSeek-V4.1-Flash-1017'].join(',')
  };
  const calls = [];
  const service = createAIService(env, async (url, options) => {
    calls.push({ url, options });
    if (options.method === 'GET') {
      return ok({ data: [
        ...ids.map((id, index) => ({
          id,
          execution_status: index === 8 ? 'exhausted' : 'ready',
          supports_vision: false,
          supports_tools: false
        })),
        { id: 'ovh:DeepSeek-V4.1-Flash-1017', execution_status: 'ready' }
      ] });
    }
    assert.equal(url, 'http://127.0.0.1:3001/v1/chat/completions');
    return ok({ choices: [{ message: { content: 'READY' } }] });
  });

  const available = await service.listModels('freellmapi');
  assert.deepEqual(available.map(model => model.id).sort(), ids.slice(0, 8).sort());
  await assert.rejects(service.generateText('freellmapi', 'ovh:DeepSeek-V4.1-Flash-1017', 'test'), /not in the permitted/);
  assert.equal(await service.generateText('freellmapi', ids[1], 'test'), 'READY');
  assert.equal(JSON.parse(calls.at(-1).options.body).model, ids[1]);
  await assert.rejects(service.listModels('freellmapi', 'image'), /does not support/);
  assert.equal(calls.filter(call => call.options.method === 'POST').length, 1);
});

test('FreeLLMAPI payment-required responses stop without retries or fallback', async () => {
  const calls = [];
  const service = createAIService({
    FREELLMAPI_BASE_URL: 'http://127.0.0.1:3001/v1',
    FREELLMAPI_API_KEY: 'test-key',
    FREELLMAPI_FREE_ONLY_CONFIRMED: 'true',
    FREELLMAPI_FREE_ONLY_CONFIRMED_ON: today,
    FREELLMAPI_ALLOWED_MODELS: 'aihorde:koboldcpp/Qwen3-14B'
  }, async (url, options) => {
    calls.push(options.method);
    if (options.method === 'GET') {
      return ok({ data: [{ id: 'aihorde:koboldcpp/Qwen3-14B', execution_status: 'ready' }] });
    }
    return Response.json({ error: 'payment required' }, { status: 402 });
  });

  await assert.rejects(service.generateText('freellmapi', 'aihorde:koboldcpp/Qwen3-14B', 'test'),
    error => error.status === 402 && /No paid fallback/.test(error.message));
  assert.deepEqual(calls, ['GET', 'POST']);
});
