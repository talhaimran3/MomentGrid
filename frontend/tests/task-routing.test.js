import test from 'node:test';
import assert from 'node:assert/strict';
import { addProviderModels, pruneTaskChains } from '../src/features/settings/task-routing.js';

const model = (id, extra = {}) => ({ id, testable: true, inputs: ['text'], outputs: ['text'], ...extra });
const gemini = { provider: 'gemini', model: 'existing', dailyRequestLimit: 5 };

test('bulk selection preserves settings, covers providers, prefers working and skips blocked or untested candidates', () => {
  const result = addProviderModels([gemini], [
    { provider: 'gemini', models: [model('existing')] },
    { provider: 'groq', models: [model('first'), model('working')] },
    { provider: 'nvidia', models: [model('candidate', { candidateOnly: true })] },
    { provider: 'requesty', models: [model('limited')] },
    { provider: 'openrouter', models: [model('free')] }
  ], [{ provider: 'groq', model: 'working', status: 'working' }, { provider: 'requesty', model: 'limited', status: 'rate_limited' }]);
  assert.deepEqual(result.chain[0], gemini);
  assert.deepEqual(result.added.map(entry => entry.model), ['working', 'free']);
  assert.deepEqual(result.skipped, ['nvidia', 'requesty']);
});

test('vision addition selects only supported image-input adapters and prunes deleted references', () => {
  const image = { inputs: ['text', 'image'] };
  const result = addProviderModels([gemini], [
    { provider: 'groq', models: [model('text'), model('qwen/qwen3.8-27b', image)] },
    { provider: 'freellmapi', models: [model('image', image)] },
    { provider: 'openrouter', models: [model('text')] }
  ], [], 'vision');
  assert.deepEqual(result.added.map(entry => entry.model), ['qwen/qwen3.8-27b']);
  assert.deepEqual(pruneTaskChains({ vision: result.chain }, [gemini]), { vision: [gemini] });
});
