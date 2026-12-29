import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aiProviders, aiTasks } from '../../backend/src/services/ai.js';
import { accessLabels, getAIProviderDirectory } from '../../backend/src/services/ai-directory.js';
import { buildCatalogue, combineProviders, filterCatalogue, catalogueKey, liveKey, makeTaskPreference, modelStatus, providerStatus, readTaskPreferences, taskPreferenceKey, legacyPreferenceKey } from '../src/features/settings/ai-models-catalogue.js';

const adapters = aiProviders({});
const directory = getAIProviderDirectory(adapters);
const providers = combineProviders({ providers: adapters, directory });
const entries = buildCatalogue(providers);

test('every existing provider, model and FreeLLMAPI qualified ID is retained', () => {
  assert.equal(providers.length, directory.length + 1);
  assert.equal(entries.length, directory.reduce((count, provider) => count + provider.models.length, 0));
  for (const provider of directory) {
    for (const model of provider.models) {
      const entry = entries.find(item => item.key === catalogueKey(provider.id, model.id));
      assert.ok(entry, provider.id + '/' + model.id);
      assert.equal(entry.bestFor, model.bestFor);
      assert.equal(entry.testable, false);
      assert.ok(accessLabels[entry.accessStatus]);
    }
  }
  assert.ok(entries.some(model => model.providerId === 'freellmapi' && model.id === 'groq:openai/gpt-oss-120b'));
  assert.equal(providerStatus(providers.find(provider => provider.id === 'openai')), 'disabled');
  assert.equal(aiTasks.length, 22);
});

test('search and combined filters use model capabilities, access and provider identity', () => {
  const source = entries.find(model => model.providerId === 'freellmapi');
  const found = filterCatalogue(entries, { query: 'FreeLLMAPI', provider: source.providerId, kind: source.kinds[0], capability: source.capabilities[0], access: source.accessStatus, status: 'planning' });
  assert.ok(found.length);
  assert.ok(found.every(model => model.providerId === source.providerId && model.capabilities.includes(source.capabilities[0])));
  assert.equal(filterCatalogue(entries, { status: 'eligible' }).length, 0);
  assert.equal(filterCatalogue(entries, { query: 'NO_SUCH_MODEL' }).length, 0);
  const recommended = filterCatalogue(entries, { recommended: true }, 'titles');
  assert.ok(recommended.length);
  assert.ok(recommended.every(model => model.recommendedTasks.includes('titles')));
});

test('live text eligibility, documented candidates and media planning stay distinct', () => {
  const models = [{ id: 'shared', name: 'Shared model', kinds: ['text', 'vision'], testable: true }];
  const fixture = [
    { id: 'first', name: 'First', ready: true, liveCapabilities: ['text', 'image'], models },
    { id: 'second', name: 'Second', ready: false, liveCapabilities: ['text'], models },
    { id: 'nvidia', name: 'NVIDIA', ready: true, liveCapabilities: ['text'], models: [] }
  ];
  const live = {
    [liveKey('first', 'text')]: { models: [{ id: 'shared', name: 'Shared model', testable: true }] },
    [liveKey('first', 'image')]: { models: [{ id: 'image', name: 'Image model', testable: true }] },
    [liveKey('second', 'text')]: { models: [{ id: 'shared', name: 'Shared model', testable: true }] },
    [liveKey('nvidia', 'text')]: { models: [{ id: 'candidate', name: 'Candidate', testable: true, candidateOnly: true }] }
  };
  const result = buildCatalogue(fixture, live);
  const text = result.find(model => model.key === catalogueKey('first', 'shared'));
  const inactive = result.find(model => model.key === catalogueKey('second', 'shared'));
  const image = result.find(model => model.id === 'image');
  assert.equal(modelStatus(text), 'eligible');
  assert.equal(modelStatus(inactive), 'planning');
  assert.equal(modelStatus(image), 'loaded');
  assert.equal(modelStatus(result.find(model => model.id === 'candidate')), 'candidate');
  assert.deepEqual(makeTaskPreference(text, { kind: 'text' }), { provider: 'first', model: 'shared', planningOnly: false });
  assert.equal(makeTaskPreference(text, { kind: 'vision' }).planningOnly, true);
  assert.equal(makeTaskPreference(image, { kind: 'image' }).planningOnly, true);
  assert.equal(makeTaskPreference(image, { kind: 'text' }), null);
  assert.equal(buildCatalogue(fixture).find(model => model.key === text.key).testable, false);
});

test('saved task assignments retain the publishing shape and legacy fallback', () => {
  const legacy = { provider: 'freellmapi', model: 'groq:openai/gpt-oss-120b', planningOnly: false };
  const saved = { titles: legacy, hashtags: { provider: 'gemini', model: 'gemini-3.1-flash-lite', planningOnly: true }, futureTask: { provider: 'unknown', model: 'keep' } };
  const storage = values => ({ getItem: key => values[key] ?? null });
  assert.deepEqual(readTaskPreferences(storage({ [taskPreferenceKey]: JSON.stringify(saved) })), saved);
  assert.deepEqual(readTaskPreferences(storage({ [legacyPreferenceKey]: JSON.stringify(legacy) })), { highlight: legacy });
  assert.deepEqual(readTaskPreferences(storage({ [taskPreferenceKey]: '{}' , [legacyPreferenceKey]: JSON.stringify(legacy) })), {});
  assert.deepEqual(readTaskPreferences(storage({ [taskPreferenceKey]: 'bad-json' })), {});
});
