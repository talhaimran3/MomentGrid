import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

let server;
let quotaFor;
let modelHealthFor;
let chooseAssistantModel;
let chooseAssistantProvider;

before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom'
  });
  ({ quotaFor, modelHealthFor, chooseAssistantModel, chooseAssistantProvider } =
    await server.ssrLoadModule('/src/features/assistant/AssistantPage.jsx'));
});

after(async () => { await server?.close(); });

test('OpenRouter ring uses provider-reported shared free requests', () => {
  const result = quotaFor('openrouter', 'vendor/model:free', {
    groups: [],
    policy: { chain: [], providerLimits: {} },
    liveQuotaSnapshots: [{ provider: 'openrouter', quota: { unit: 'requests/day', limit: 50, remaining: 37 } }]
  }, null);
  assert.equal(result.percent, 26);
  assert.equal(result.title, '37 remaining');
  assert.match(result.detail, /Live shared OpenRouter/);
});

test('Groq ring uses its model request/day provider header', () => {
  const result = quotaFor('groq', 'openai/gpt-oss-20b', {
    groups: [],
    policy: { chain: [], providerLimits: {} },
    quotaSnapshots: [{ provider: 'groq', model: 'openai/gpt-oss-20b', quota: { metrics: [
      { unit: 'requests/day', limit: 100, remaining: 72 },
      { unit: 'tokens/minute', limit: 6000, remaining: 5000 }
    ] } }]
  }, null);
  assert.equal(result.percent, 28);
  assert.equal(result.title, '72 requests/day remaining');
});

test('Gemini ring uses manually configured per-model request threshold', () => {
  const result = quotaFor('gemini', 'gemini-3.1-flash-lite', {
    groups: [{ provider: 'gemini', model: 'gemini-3.1-flash-lite', status: 'success', attempts: 4, totalTokens: 800, reported: 4 }],
    policy: { chain: [{ provider: 'gemini', model: 'gemini-3.1-flash-lite', dailyRequestLimit: 20 }], providerLimits: {} }
  }, null);
  assert.equal(result.percent, 20);
  assert.equal(result.title, '16 requests remaining');
});

test('Requesty ring clearly estimates the shared allowance from MomentGrid attempts', () => {
  const result = quotaFor('requesty', 'google/gemma-4-31b-it', {
    groups: [{ provider: 'requesty', model: 'google/gemma-4-31b-it', status: 'success', attempts: 12, totalTokens: 900, reported: 1 }],
    policy: { chain: [], providerLimits: {} }
  }, { ready: true, freeQuota: { scope: 'provider', limit: 200 } });
  assert.equal(result.percent, 6);
  assert.equal(result.title, '188 requests remaining');
  assert.match(result.detail, /MomentGrid calls only/);
});

test('unknown provider balance is shown as unavailable rather than fabricated', () => {
  const result = quotaFor('gemini', 'gemma-4-31b-it', {
    groups: [],
    policy: { chain: [], providerLimits: {} }
  }, null);
  assert.equal(result.percent, null);
  assert.equal(result.title, 'No quota balance available');
});


test('Assistant prefers a recently successful model over saved failed or rate-limited models', () => {
  const models = [
    { id: 'bad-model', testable: true },
    { id: 'working-model', testable: true },
    { id: 'candidate-model', testable: true, candidateOnly: true }
  ];
  const usage = { modelHealth: [
    { provider: 'gemini', model: 'bad-model', status: 'unavailable', checkedAt: '2026-12-30T06:00:00.000Z', detail: 'HTTP 502' },
    { provider: 'gemini', model: 'working-model', status: 'working', checkedAt: '2026-12-30T06:10:00.000Z', detail: 'Response received' }
  ] };
  assert.equal(chooseAssistantModel(models, usage, 'gemini', 'bad-model'), 'working-model');
  assert.equal(modelHealthFor(usage, 'gemini', 'bad-model').status, 'unavailable');
});

test('Assistant chooses an untested non-candidate model when no recent test passed', () => {
  const models = [
    { id: 'limited-model', testable: true },
    { id: 'untested-model', testable: true },
    { id: 'nvidia-candidate', testable: true, candidateOnly: true }
  ];
  const usage = { modelHealth: [
    { provider: 'groq', model: 'limited-model', status: 'rate_limited', checkedAt: '2026-12-30T06:00:00.000Z' }
  ] };
  assert.equal(chooseAssistantModel(models, usage, 'groq'), 'untested-model');
});

test('Assistant chooses a recently working provider instead of a configured but untested first gateway', () => {
  const providers = [{ id: 'freellmapi' }, { id: 'gemini' }, { id: 'groq' }];
  const usage = { modelHealth: [
    { provider: 'groq', model: 'openai/gpt-oss-20b', status: 'working', checkedAt: '2026-12-30T06:00:00.000Z' }
  ] };
  assert.equal(chooseAssistantProvider(providers, usage), 'groq');
  assert.equal(chooseAssistantProvider(providers, usage, '', '', null, ['groq']), 'gemini');
});

test('Assistant does not auto-select a model whose recent tests all failed', () => {
  const models = [{ id: 'failed', testable: true }];
  const usage = { modelHealth: [
    { provider: 'openrouter', model: 'failed', status: 'rate_limited', checkedAt: '2026-12-30T06:00:00.000Z' }
  ] };
  assert.equal(chooseAssistantModel(models, usage, 'openrouter'), '');
});

test('Assistant prefers a proven provider over an untested provider saved in an old conversation', () => {
  const providers = [{ id: 'freellmapi' }, { id: 'groq' }];
  const usage = { modelHealth: [
    { provider: 'groq', model: 'openai/gpt-oss-20b', status: 'working', checkedAt: '2026-12-30T06:00:00.000Z' }
  ] };
  assert.equal(chooseAssistantProvider(providers, usage, 'freellmapi', 'gateway:model'), 'groq');
});

test('saved diagnostic status remains visible without using stale results for automatic selection', () => {
  const diagnostic = { provider: 'groq', model: 'one', status: 'working', checkedAt: '2026-12-30T06:10:00.000Z', stale: false, latencyMs: 900 };
  assert.equal(modelHealthFor({ modelDiagnostics: [diagnostic] }, 'groq', 'one').status, 'working');
  assert.equal(modelHealthFor({ modelDiagnostics: [{ ...diagnostic, stale: true }] }, 'groq', 'one').status, 'untested');
});
