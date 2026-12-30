import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

let server;
let quotaFor;

before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom'
  });
  ({ quotaFor } = await server.ssrLoadModule('/src/features/assistant/AssistantPage.jsx'));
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
