import test from 'node:test';
import assert from 'node:assert/strict';
import { taskChain, resolveTaskChains, packRoutingChain, unpackRoutingChain, MAX_CHAIN_MODELS } from '../src/services/ai-task-routing.js';
import { sameAIChain } from '../src/services/ai-chain-match.js';

const gemini = { provider: 'gemini', model: 'gemini-3.1-flash-lite', dailyRequestLimit: 3, dailyTokenLimit: null };
const groq = { provider: 'groq', model: 'openai/gpt-oss-20b', dailyRequestLimit: null, dailyTokenLimit: null };
const vision = { ...groq, model: 'qwen/qwen3.8-27b' };
const pool = [gemini, groq, vision];

test('legacy routing remains the default; vision excludes text-only providers', () => {
  assert.deepEqual(unpackRoutingChain(pool), { chain: pool, taskChains: {} });
  assert.deepEqual(taskChain({ chain: pool }, 'moments'), pool);
  assert.deepEqual(taskChain({ chain: pool }, 'vision'), [gemini, vision]);
  assert.equal(MAX_CHAIN_MODELS, 16);
});

test('task overrides keep order, inherit thresholds, and survive JSON persistence', () => {
  const custom = resolveTaskChains({ publishing: [groq, { ...gemini, dailyRequestLimit: 100 }], vision: [vision, gemini] }, pool);
  const stored = unpackRoutingChain(JSON.parse(JSON.stringify(packRoutingChain(pool, custom))));
  const policy = { chain: stored.chain, taskChains: resolveTaskChains(stored.taskChains, stored.chain) };
  assert.deepEqual(taskChain(policy, 'publishing'), [groq, gemini]);
  assert.deepEqual(taskChain(policy, 'vision'), [vision, gemini]);
  assert.deepEqual(taskChain(policy, 'automation'), pool);
  assert.equal(sameAIChain(taskChain(policy, 'publishing'), [groq, gemini]), true);
  assert.equal(sameAIChain(taskChain(policy, 'publishing'), [gemini, groq]), false);
});

test('task overrides reject invalid tasks, empty chains, duplicates and unsupported or unapproved models', () => {
  for (const input of [{ unknown: [gemini] }, { vision: [groq] }, { vision: [] }, { moments: [gemini, gemini] }, { research: [{ provider: 'paid', model: 'x' }] }]) {
    assert.throws(() => resolveTaskChains(input, pool), { status: 400 });
  }
});
