import test from 'node:test';
import assert from 'node:assert/strict';
import { sameAIChain } from '../src/services/ai-chain-match.js';

const gemini = { provider: 'gemini', model: 'gemini-3.1-flash-lite', dailyTokenLimit: null, dailyRequestLimit: 5 };
const router = { provider: 'openrouter', model: 'vendor/vision:free', dailyTokenLimit: null, dailyRequestLimit: null };

test('JSONB key order and missing optional limits do not change approved chain identity', () => {
  const reordered = { dailyRequestLimit: 5, model: gemini.model, provider: gemini.provider, dailyTokenLimit: null };
  assert.notEqual(JSON.stringify([gemini]), JSON.stringify([reordered]));
  assert.equal(sameAIChain([gemini, router], [reordered, { provider: router.provider, model: router.model }]), true);
  assert.equal(sameAIChain([], []), true);
});

test('real changes to approved models, fallback order and usage limits still reject', () => {
  for (const changed of [
    [router, gemini], [gemini], [gemini, { ...router, provider: 'openai' }],
    [{ ...gemini, dailyRequestLimit: 6 }, router],
    [{ ...gemini, dailyTokenLimit: 100 }, router],
    [{ ...gemini, model: 'different' }, router], null, [null, router]
  ]) assert.equal(sameAIChain([gemini, router], changed), false);
});
