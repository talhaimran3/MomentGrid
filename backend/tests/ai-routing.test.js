import test from 'node:test';
import assert from 'node:assert/strict';
import { createAIService, reportedTokenUsage } from '../src/services/ai.js';
import { getAIUsage, getRoutingPolicy, runTextTask, saveRoutingPolicy, summarizeModelHealth, validateChain } from '../src/services/ai-routing.js';

const gemini = { provider: 'gemini', model: 'gemini-3.1-flash-lite' };
const groq = { provider: 'groq', model: 'openai/gpt-oss-20b' };
const ollama = { provider: 'ollama', model: 'qwen:local' };
const error = status => Object.assign(new Error('untrusted upstream secret'), { status });
const usage = { inputTokens: 20, outputTokens: 10, totalTokens: 30 };

function fixture(policy = { chain: [], providerLimits: {} }) {
  const events = [];
  let saved = policy;
  const db = {
    aiRoutingPolicy: {
      async findUnique() { return saved; },
      async upsert({ update }) { saved = update; }
    },
    aiUsageEvent: {
      async create({ data }) {
        const event = { ...data, id: String(events.length), createdAt: new Date() };
        events.push(event); return event;
      },
      async update({ where, data }) { Object.assign(events.find(e => e.id === where.id), data); },
      async aggregate({ where }) {
        return { _sum: { totalTokens: events.filter(e => e.provider === where.provider && (!where.model || e.model === where.model)).reduce((sum,e) => sum + (e.totalTokens || 0), 0) } };
      },
      async count({ where }) {
        return events.filter(e => e.provider === where.provider && e.model === where.model && e.status !== 'skipped').length;
      },
      async groupBy() {
        return events.map(e => ({ provider: e.provider, model: e.model, status: e.status,
          _sum: { inputTokens: e.inputTokens ?? null, outputTokens: e.outputTokens ?? null, totalTokens: e.totalTokens ?? null },
          _count: { _all: 1, totalTokens: e.totalTokens == null ? 0 : 1 } }));
      },
      async findMany() { return events; }
    }
  };
  return { db, events };
}

test('fallback switches after quota and timeout, reports live attempts and ends on first success', async () => {
  const { db, events } = fixture();
  const calls = [], snapshots = [];
  const result = await runTextTask({ db, chain: [gemini, groq, ollama], task: 'research', prompt: 'private notes',
    ai: { async generateTextDetailed(provider) {
      calls.push(provider);
      if (provider === 'gemini') throw error(429);
      if (provider === 'groq') throw error(502);
      return { output: 'idea', usage };
    } }, onAttempt: async history => snapshots.push(history) });
  assert.deepEqual(calls, ['gemini', 'groq', 'ollama']);
  assert.equal(result.provider, 'ollama');
  assert.deepEqual(events.map(e => e.status), ['failed', 'failed', 'success']);
  assert.equal(events[2].totalTokens, 30);
  assert.equal(events[0].totalTokens, undefined);
  assert.equal(snapshots[2][1].status, 'running');
  assert.ok(!JSON.stringify(events).includes('private notes'));
  assert.ok(!JSON.stringify(events).includes('upstream secret'));
  const summary = await getAIUsage(db);
  assert.equal(summary.groups[0].totalTokens, null);
  assert.equal(summary.groups[2].reported, 1);
});

test('provider and model tracked thresholds skip exhausted entries without making calls', async () => {
  const { db, events } = fixture({ chain: [{ ...groq, dailyTokenLimit: 10 }], providerLimits: { gemini: 20 } });
  events.push({ id: 'older1', provider: 'gemini', model: 'another-model', totalTokens: 20 }, { id: 'older2', ...groq, totalTokens: 10 });
  const calls = [];
  await runTextTask({ db, chain: [gemini, groq, ollama], task: 'research', prompt: 'topic',
    ai: { async generateTextDetailed(provider) { calls.push(provider); return { output: 'ready', usage }; } } });
  assert.deepEqual(calls, ['ollama']);
  assert.deepEqual(events.slice(2).map(e => e.status), ['skipped','skipped','success']);
});

test('per-model daily request thresholds skip a model after the tracked request count', async () => {
  const { db, events } = fixture({ chain: [{ ...gemini, dailyRequestLimit: 2 }], providerLimits: {} });
  events.push(
    { id: 'older-request-1', provider: 'gemini', model: gemini.model, status: 'success' },
    { id: 'older-request-2', provider: 'gemini', model: gemini.model, status: 'failed' }
  );
  const calls = [];
  await runTextTask({ db, chain: [gemini, groq], task: 'research', prompt: 'topic',
    ai: { async generateTextDetailed(provider) { calls.push(provider); return { output: 'ready', usage }; } } });
  assert.deepEqual(calls, ['groq']);
  assert.equal(events.at(-2).status, 'skipped');
  assert.equal(events.at(-1).status, 'success');
});

test('fallback is bounded, rejects duplicates and disabled providers, and never retries invalid input', async () => {
  assert.throws(() => validateChain([gemini, gemini]), /Duplicate/);
  assert.throws(() => validateChain([{ provider: 'openai', model: 'paid' }]), /Invalid/);
  assert.throws(() => validateChain(Array(17).fill(gemini)), /16/);
  assert.throws(() => validateChain([{ ...gemini, dailyRequestLimit: 0 }]), /threshold/);
  const { db, events } = fixture();
  await assert.rejects(runTextTask({ db, chain: [gemini, groq], task: 'research', prompt: 'topic',
    ai: { async generateTextDetailed() { throw error(400); } } }), /Invalid AI request/);
  assert.equal(events.length, 1);
  await assert.rejects(runTextTask({ db, chain: [gemini, groq], task: 'research', prompt: 'topic',
    ai: { async generateTextDetailed() { throw error(402); } } }), /No paid model/);
  assert.equal(events.length, 3);
});

test('invalid structured response can switch model and still track its reported usage', async () => {
  const { db, events } = fixture();
  const result = await runTextTask({ db, chain: [gemini, groq], task: 'publishing', prompt: 'notes', validate: JSON.parse,
    ai: { async generateTextDetailed(provider) { return { output: provider === 'gemini' ? 'bad JSON' : '{"title":"ok"}', usage }; } } });
  assert.equal(result.output.title, 'ok');
  assert.equal(events[0].status, 'failed');
  assert.equal(events[0].totalTokens, 30);
});

test('unknown counts stay null; Gemini full total, Ollama and OpenAI-compatible counts are reported', async () => {
  assert.deepEqual(reportedTokenUsage('gemini', {}), { inputTokens: null, outputTokens: null, totalTokens: null });
  assert.deepEqual(reportedTokenUsage('gemini', { usageMetadata: { promptTokenCount: 20, candidatesTokenCount: 10, totalTokenCount: 40 } }), { inputTokens: 20, outputTokens: 10, totalTokens: 40 });
  assert.deepEqual(reportedTokenUsage('ollama', { prompt_eval_count: 20, eval_count: 10 }), usage);
  assert.deepEqual(reportedTokenUsage('groq', { usage: { prompt_tokens: 20, completion_tokens: 10, total_tokens: 30 } }), usage);
  const service = createAIService({ OLLAMA_BASE_URL: 'http://127.0.0.1:11434', OLLAMA_LOCAL_ONLY: 'true' },
    async url => Response.json(url.endsWith('/api/tags') ? { models: [{ name: 'qwen:local', digest: 'abc' }] } : { message: { content: 'ready' }, prompt_eval_count: 20, eval_count: 10 }));
  assert.deepEqual(await service.generateTextDetailed('ollama','qwen:local','test'), { output: 'ready', usage });
  assert.equal(await service.generateText('ollama','qwen:local','test'), 'ready');
});

test('routing policy persists only validated IDs and thresholds', async () => {
  const { db } = fixture();
  assert.deepEqual(await saveRoutingPolicy({ chain: [gemini], providerLimits: { gemini: 1000 } }, db), { chain: [{ ...gemini, dailyTokenLimit: null, dailyRequestLimit: null }], providerLimits: { gemini: 1000 } });
  await assert.rejects(saveRoutingPolicy({ chain: [gemini], providerLimits: { gemini: -1 } }, db), /Invalid/);
});

test('Groq and OpenRouter expose only timestamped documented quota snapshots, including quota exhaustion', async () => {
  const today = new Date().toISOString().slice(0, 10);
  const env = { GROQ_API_KEY: 'fixture', GROQ_FREE_TIER_CONFIRMED: 'true', GROQ_FREE_TIER_CONFIRMED_ON: today,
    OPENROUTER_API_KEY: 'fixture', OPENROUTER_FREE_TIER_CONFIRMED: 'true', OPENROUTER_FREE_TIER_CONFIRMED_ON: today };
  const free = 'company/model:free';
  const service = createAIService(env, async url => {
    if (url.includes('groq') && url.endsWith('/models')) return Response.json({ data: [{ id: groq.model }] });
    if (url.includes('groq')) return Response.json({ error: 'secret' }, { status: 429,
      headers: {
        'x-ratelimit-limit-requests': '100', 'x-ratelimit-remaining-requests': '12',
        'x-ratelimit-limit-tokens': '1000', 'x-ratelimit-remaining-tokens': '0',
        'x-ratelimit-reset-requests': '1h', 'x-ratelimit-reset-tokens': '3s'
      } });
    if (url.endsWith('/models')) return Response.json({ data: [{ id: free, pricing: { prompt: '0', completion: '0' }, architecture: { input_modalities: ['text'], output_modalities: ['text'] } }] });
    if (url.endsWith('/key')) return Response.json({ data: { is_free_tier: true, free_model_daily_requests: { limit: 50, remaining: 0 }, secret: 'never store' } });
    assert.fail('No inference on exhausted quota');
  });
  await assert.rejects(service.generateTextDetailed('groq', groq.model, 'topic'), e =>
    e.status === 429 && e.quota.metrics.some(q => q.unit === 'tokens/minute' && q.remaining === 0) &&
    e.quota.metrics.some(q => q.unit === 'requests/day' && q.remaining === 12) && !e.message.includes('secret'));
  await assert.rejects(service.generateTextDetailed('openrouter', free, 'topic'), e => e.status === 429 && e.quota.unit === 'requests/day' && e.quota.remaining === 0 && !JSON.stringify(e.quota).includes('secret'));
});

test('new usage and routing API endpoints require authentication and CSRF for mutations', async t => {
  const { default: express } = await import('express');
  const { default: jwt } = await import('jsonwebtoken');
  const { createAIRouter } = await import('../src/routes/ai.routes.js');
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'fixture-auth-secret-long-enough-for-ai-test';
  const { db } = fixture();
  const app = express();
  app.use(express.json());
  app.use('/api/ai', createAIRouter({}, undefined, db));
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  });
  await new Promise(resolve => server.once('listening', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/ai';
  const cookie = 'mg_session=' + jwt.sign({ sub: 'owner', email: 'talhatlh3@gmail.com' }, process.env.JWT_SECRET, { issuer: 'momentgrid', audience: 'momentgrid-app' });
  assert.equal((await fetch(url + '/usage')).status, 401);
  assert.equal((await fetch(url + '/research/providers')).status, 401);
  assert.equal((await fetch(url + '/research/history/abcdefghijk')).status, 401);
  const headers = { Cookie: cookie, 'Content-Type': 'application/json' };
  const body = JSON.stringify({ chain: [gemini], providerLimits: {} });
  assert.equal((await fetch(url + '/routing', { method: 'POST', headers, body })).status, 403);
  assert.equal((await fetch(url + '/research/search', { method: 'POST', headers, body: '{}' })).status, 403);
  const { csrfToken } = await (await fetch(url + '/providers', { headers })).json();
  headers['X-MomentGrid-AI'] = csrfToken;
  const blocked = await fetch(url + '/research/search', { method: 'POST', headers, body: JSON.stringify({ platform: 'tiktok', query: 'trampoline' }) });
  assert.equal(blocked.status, 409);
  assert.match((await blocked.json()).error, /disabled/);
  assert.equal((await fetch(url + '/routing', { method: 'POST', headers, body })).status, 200);
  const response = await fetch(url + '/usage', { headers });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).policy.chain[0].provider, 'gemini');
});


test('recent diagnostic health uses the latest result and distinguishes quota from unavailable', () => {
  const now = Date.now();
  const events = [
    { provider: 'gemini', model: 'flash', task: 'diagnostic', status: 'success', reason: null, createdAt: new Date(now - 60000) },
    { provider: 'gemini', model: 'flash', task: 'diagnostic', status: 'failed', reason: 'Provider service returned an error (HTTP 502).', createdAt: new Date(now - 30000) },
    { provider: 'groq', model: 'oss', task: 'diagnostic', status: 'failed', reason: 'Provider quota or rate limit reached (HTTP 429).', createdAt: new Date(now - 20000) },
    { provider: 'agnes', model: 'flash', task: 'assistant-chat', status: 'success', reason: null, createdAt: new Date(now - 10000) },
    { provider: 'requesty', model: 'model', task: 'research', status: 'success', reason: null, createdAt: new Date(now - 5000) },
    { provider: 'ollama', model: 'local', task: 'diagnostic', status: 'success', reason: null, createdAt: new Date(now - 25 * 60 * 60 * 1000) }
  ];
  const health = summarizeModelHealth(events, now);
  assert.deepEqual(health.map(item => [item.provider, item.model, item.status]), [
    ['agnes', 'flash', 'working'],
    ['groq', 'oss', 'rate_limited'],
    ['gemini', 'flash', 'unavailable']
  ]);
  assert.match(health.find(item => item.provider === 'gemini').detail, /HTTP 502/);
});

test('diagnostic stores measured latency and result, including older history without advertising it as current', async () => {
  const { db, events } = fixture();
  const calls = [];
  await runTextTask({ db, chain: [gemini], task: 'diagnostic', prompt: 'READY',
    ai: { async generateTextDetailed(provider, model, prompt) { calls.push({ provider, model, prompt }); return { output: 'READY', usage }; } } });
  assert.equal(calls.length, 1);
  assert.equal(typeof events[0].latencyMs, 'number');
  assert.ok(events[0].finishedAt instanceof Date);
  const recent = summarizeModelHealth(events)[0];
  assert.equal(recent.status, 'working');
  assert.equal(recent.latencyMs, events[0].latencyMs);
  const tomorrow = Date.now() + 25 * 60 * 60 * 1000;
  assert.deepEqual(summarizeModelHealth(events, tomorrow), []);
  assert.equal(summarizeModelHealth(events, tomorrow, true)[0].stale, true);
  assert.equal((await getAIUsage(db, true)).modelDiagnostics[0].status, 'working');
});

test('assistant diagnostic does not call paid or unverified NVIDIA candidates and returns persisted result', async t => {
  const { default: express } = await import('express');
  const { default: jwt } = await import('jsonwebtoken');
  const { createAIRouter } = await import('../src/routes/ai.routes.js');
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'fixture-auth-secret-long-enough-for-ai-test';
  const { db, events } = fixture();
  const calls = [];
  const service = { async generateTextDetailed(provider, model, prompt, maxTokens) { calls.push({ provider, model, prompt, maxTokens }); return { output: 'READY', usage }; } };
  const app = express();
  app.use(express.json());
  app.use('/api/ai', createAIRouter({}, service, db));
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previous;
  });
  await new Promise(resolve => server.once('listening', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/ai';
  const headers = { Cookie: 'mg_session=' + jwt.sign({ sub: 'owner', email: 'talhatlh3@gmail.com' }, process.env.JWT_SECRET, { issuer: 'momentgrid', audience: 'momentgrid-app' }), 'Content-Type': 'application/json' };
  const post = (provider, model) => fetch(url + '/test', { method: 'POST', headers, body: JSON.stringify({ provider, model, assistant: true }) });
  assert.equal((await post('groq', groq.model)).status, 403);
  headers['X-MomentGrid-AI'] = (await (await fetch(url + '/providers', { headers })).json()).csrfToken;
  assert.equal((await post('openai', 'paid')).status, 409);
  assert.equal((await post('nvidia', 'candidate')).status, 409);
  assert.equal((await post('freellmapi', 'nvidia:candidate')).status, 409);
  assert.equal(calls.length, 0);
  const response = await post('groq', groq.model);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.diagnostic.status, 'working');
  assert.equal(result.diagnostic.latencyMs, events[0].latencyMs);
  assert.deepEqual(calls, [{ provider: 'groq', model: groq.model, prompt: 'Reply with exactly one word: READY', maxTokens: 256 }]);
  assert.equal((await post('groq', groq.model)).status, 429);
  assert.equal(calls.length, 1);
});

test('visual requests use the existing free usage ledger and never fall back to text-only inference', async () => {
  const router = { provider: 'openrouter', model: 'vendor/vision:free' };
  const { db, events } = fixture({ chain: [gemini, router], providerLimits: {} });
  const images = [Buffer.from('PRIVATE_FRAME')];
  const calls = [];
  const generated = await runTextTask({
    db, chain: [gemini, router], task: 'ranking-analysis', prompt: 'private visual context', images,
    ai: {
      async generateTextDetailed() { assert.fail('Vision must not use text-only inference'); },
      async generateVisionDetailed(provider, model, prompt, frames) {
        assert.equal(frames, images);
        calls.push(provider);
        if (provider === 'gemini') throw error(429);
        return { output: '{"score":70}', usage };
      }
    }, validate: JSON.parse
  });
  assert.deepEqual(calls, ['gemini', 'openrouter']);
  assert.equal(generated.output.score, 70);
  assert.deepEqual(events.map(item => item.status), ['failed', 'success']);
  assert.ok(!JSON.stringify(events).includes('PRIVATE_FRAME'));
  assert.ok(!JSON.stringify(events).includes('private visual context'));
});

test('saved task overrides survive legacy pool edits with canonical thresholds', async () => {
  const { db } = fixture();
  await saveRoutingPolicy({ chain: [gemini, groq], providerLimits: {}, taskChains: { publishing: [groq, gemini] } }, db);
  await saveRoutingPolicy({ chain: [{ ...gemini, dailyRequestLimit: 4 }, groq], providerLimits: {} }, db);
  const policy = await getRoutingPolicy(db);
  assert.equal(policy.taskChains.publishing[0].provider, 'groq');
  assert.equal(policy.taskChains.publishing[1].dailyRequestLimit, 4);
});
