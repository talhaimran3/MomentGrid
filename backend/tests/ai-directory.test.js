import test from 'node:test';
import assert from 'node:assert/strict';
import { aiProviders, aiTasks, createAIService } from '../src/services/ai.js';
import { getAIProviderDirectory, accessLabels } from '../src/services/ai-directory.js';

const today = new Date().toISOString().slice(0, 10);
const routerEnv = { OPENROUTER_API_KEY: 'fake', OPENROUTER_FREE_TIER_CONFIRMED: 'true', OPENROUTER_FREE_TIER_CONFIRMED_ON: today };
const modelId = 'test/model:free';
const freeModel = { id: modelId, pricing: { prompt: '0', completion: '0' }, architecture: { input_modalities: ['text'], output_modalities: ['text'] } };

test('directory is sizeable, source-linked, unique, compatible and never grants inference', () => {
  const directory = getAIProviderDirectory(aiProviders({}));
  assert.ok(directory.length >= 45);
  assert.ok(directory.reduce((count, p) => count + p.models.length, 0) >= 238);
  assert.equal(new Set(directory.map(p => p.id)).size, directory.length);
  assert.equal(directory[0].id, 'freellmapi');
  assert.ok(directory.every(p => !p.ready));
  for (const provider of directory) {
    assert.ok(accessLabels[provider.accessStatus]);
    assert.match(provider.source, /^https:\/\//);
    assert.equal(new Set(provider.models.map(m => m.id)).size, provider.models.length);
    for (const model of provider.models) {
      assert.equal(model.testable, false);
      assert.ok(model.bestFor && model.capabilities.length && model.quota && model.commercialUse);
      assert.ok(model.kinds.every(kind => aiTasks.some(task => task.kind === kind)));
    }
  }
  for (const excluded of ['openai', 'sambanova', 'together', 'huggingface', 'pika', 'ideogram']) {
    assert.ok(!directory.some(p => p.id === excluded));
  }
});

test('Requesty free-plan shared request limit is documented once at provider scope', () => {
  const requesty = getAIProviderDirectory(aiProviders({})).find(provider => provider.id === 'requesty');
  assert.deepEqual(requesty.freeQuota, {
    scope: 'provider',
    metric: 'requests/day',
    limit: 200,
    label: 'Shared free-model request pool'
  });
});

test('every catalog-only provider and text model is rejected before network access', async () => {
  const service = createAIService({ CLOUDFLARE_API_KEY: 'fake', CEREBRAS_API_KEY: 'fake', ELEVENLABS_API_KEY: 'fake' }, () => assert.fail('Unexpected provider call'));
  const directory = getAIProviderDirectory(aiProviders({}));
  for (const provider of directory) {
    if (provider.hasAdapter) continue;
    await assert.rejects(service.listModels(provider.id), /Unknown AI provider/);
    for (const model of provider.models) {
      await assert.rejects(service.generateText(provider.id, model.id, 'test'), /Unknown AI provider/);
    }
  }
});

test('current confirmation is required for cloud credentials and gateway', async () => {
  for (const date of ['', '2000-01-01', '2099-01-01']) {
    const service = createAIService({ ...routerEnv, OPENROUTER_FREE_TIER_CONFIRMED_ON: date }, () => assert.fail('Network must not run'));
    await assert.rejects(service.generateText('openrouter', modelId, 'test'), /confirmation/);
  }
});

test('OpenRouter blocks funded and unknown accounts, exhausted quotas and paid requests before POST', async () => {
  for (const account of [{ is_free_tier: false }, {}, { is_free_tier: true, free_model_daily_requests: { remaining: 0 } }]) {
    const service = createAIService(routerEnv, async (url, options) => {
      assert.equal(options.method, 'GET');
      return Response.json(url.endsWith('/key') ? { data: account } : { data: [freeModel] });
    });
    await assert.rejects(service.generateText('openrouter', modelId, 'test'), /unfunded|quota/);
    await assert.rejects(service.generateText('openrouter', 'test/model', 'test'), /not in the permitted/);
  }
});

test('gateway allowlist cannot approve arbitrary upstream paid IDs or router aliases', async () => {
  const service = createAIService({ FREELLMAPI_BASE_URL: 'http://127.0.0.1:8080/v1', FREELLMAPI_API_KEY: 'fake',
    FREELLMAPI_FREE_ONLY_CONFIRMED: 'true', FREELLMAPI_FREE_ONLY_CONFIRMED_ON: today,
    FREELLMAPI_ALLOWED_MODELS: 'groq:openai/gpt-oss-20b,groq:openai/gpt-oss-120b,groq:paid,openrouter:paid:free,ollama:cloud,agnes:agnes-3.0-pro,nvidia:z-ai/glm4.7'
  }, async (url, options) => {
    assert.equal(options.method, 'GET');
    return Response.json({ data: [{ id: 'groq:openai/gpt-oss-120b', execution_status: 'exhausted' }, ...['groq:openai/gpt-oss-20b','groq:paid','openrouter:paid:free','ollama:cloud','agnes:agnes-3.0-pro','nvidia:z-ai/glm4.7'].map(id => ({ id, execution_status: 'ready' }))] });
  });
  assert.deepEqual((await service.listModels('freellmapi')).map(model => model.id), ['groq:openai/gpt-oss-20b']);
  for (const model of ['groq:openai/gpt-oss-120b', 'groq:paid', 'openrouter:paid:free', 'ollama:cloud', 'agnes:agnes-3.0-pro', 'nvidia:z-ai/glm4.7']) {
    await assert.rejects(service.generateText('freellmapi', model, 'test'), /not in the permitted/);
  }
});

test('NVIDIA deprecated candidates and non-chat catalog entries cannot be called', async () => {
  const service = createAIService({ NVIDIA_API_KEY: 'fake', NVIDIA_FREE_TIER_CONFIRMED: 'true', NVIDIA_FREE_TIER_CONFIRMED_ON: today }, () => assert.fail('Deprecated endpoint must not run'));
  for (const id of ['deepseek-ai/deepseek-v4-flash', 'deepseek-ai/deepseek-v4.1-flash', 'minimaxai/minimax-m3', 'z-ai/glm4.7']) {
    await assert.rejects(service.generateText('nvidia', id, 'test'), /not in the permitted/);
  }
  const router = createAIService(routerEnv, async (url, options) => {
    assert.equal(options.method, 'GET');
    return Response.json({ data: [{ ...freeModel, id: 'scaledown/toolcall:free' }, { ...freeModel, id: '~test/latest:free' }] });
  });
  assert.deepEqual(await router.listModels('openrouter'), []);
});

test('payment-required errors are explicit and do not retry or fall back', async () => {
  const calls = [];
  const service = createAIService(routerEnv, async (url, options) => {
    calls.push(options.method);
    if (url.endsWith('/models')) return Response.json({ data: [freeModel] });
    if (url.endsWith('/key')) return Response.json({ data: { is_free_tier: true } });
    return Response.json({ error: 'private message' }, { status: 402 });
  });
  await assert.rejects(service.generateText('openrouter', modelId, 'test'), error => error.status === 402 && !error.message.includes('private message'));
  assert.deepEqual(calls, ['GET', 'GET', 'POST', 'GET']);
  assert.equal(calls.filter(method => method === 'POST').length, 1, 'the failed inference is not retried; only a quota GET follows it');
});
