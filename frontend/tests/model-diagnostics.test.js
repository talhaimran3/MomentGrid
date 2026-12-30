import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnosticTargets, runModelDiagnostics } from '../src/features/assistant/model-diagnostics.js';

const model = id => ({ id, testable: true });
const group = (id, models, ready = true) => ({ provider: { id, ready }, models });
const targets = diagnosticTargets([group('groq', [model('one'), model('two')])]);

test('only configured eligible text entries are deduplicated and selected', () => {
  assert.deepEqual(diagnosticTargets([
    group('groq', [model('one'), model('one'), { id: 'media', testable: false }]),
    group('freellmapi', [model('groq:one'), model('nvidia:candidate')]),
    group('nvidia', [{ ...model('candidate'), candidateOnly: true }]),
    group('openai', [model('paid')]), group('gemini', [model('one')], false)
  ]).map(x => [x.provider, x.model]), [['groq', 'one'], ['freellmapi', 'groq:one']]);
});

test('bulk sends one test at a time with cooldown and records progress even for quota errors', async () => {
  let clock = 100000;
  const starts = [], updates = [], results = [];
  await runModelDiagnostics(targets, {
    now: () => clock, wait: async ms => { clock += ms; }, shouldStop: () => false,
    onProgress: p => updates.push(p), onResult: r => results.push(r),
    test: async target => {
      starts.push(clock);
      if (target.model === 'two') throw Object.assign(new Error('Quota'), { status: 429, diagnostic: { status: 'rate_limited' } });
      return { diagnostic: { status: 'working' } };
    }
  });
  assert.deepEqual(starts, [100000, 110200]);
  assert.equal(results.length, 2);
  assert.equal(updates.at(-1).completed, 2);
  assert.equal(updates.at(-1).working, 1);
  assert.equal(updates.at(-1).rate_limited, 1);
  assert.equal(updates.at(-1).running, false);
});

test('payment, ambiguous transport failure and stop prevent further inference', async () => {
  for (const mode of ['payment', 'transport', 'stop']) {
    let count = 0, stopped = false, progress;
    await runModelDiagnostics(targets, {
      now: () => 100000, wait: async () => {}, shouldStop: () => stopped,
      onProgress: p => { progress = p; }, onResult: () => {},
      test: async () => {
        count++;
        if (mode === 'payment') throw Object.assign(new Error('Payment'), { status: 402, diagnostic: { status: 'blocked' } });
        if (mode === 'transport') throw new Error('Network unavailable');
        stopped = true;
        return { diagnostic: { status: 'working' } };
      }
    });
    assert.equal(count, 1);
    assert.equal(progress.completed, mode === 'transport' ? 0 : 1);
    assert.equal(progress.running, false);
    assert.ok(progress.message);
  }
});
