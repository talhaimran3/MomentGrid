import test from 'node:test';
import assert from 'node:assert/strict';
import { aiProviders, aiTasks, createAIService } from '../src/services/ai.js';
import { describeAIModel } from '../src/services/ai-model-catalog.js';
const today = new Date().toISOString().slice(0, 10);

const provider = id => aiProviders({}).find(item => item.id === id);
const describe = (id, model, kind = 'text') => describeAIModel(provider(id), { id: model, name: model }, kind);

test('documented profiles distinguish reasoning, image and video generation', () => {
  const reasoning = describe('groq', 'openai/gpt-oss-120b');
  assert.ok(reasoning.capabilities.includes('Reasoning'));
  assert.ok(reasoning.recommendedTasks.includes('ranking'));
  assert.deepEqual(reasoning.outputs, ['text']);
  assert.match(reasoning.integration, /Text-only/);
  const image = describe('agnes', 'agnes-image-2.5-flash', 'image');
  assert.ok(image.capabilities.includes('Text to image'));
  assert.deepEqual(image.outputs, ['image']);
  assert.deepEqual(image.recommendedTasks, ['image']);
  const video = describe('agnes', 'agnes-video-2.5-flash', 'video');
  assert.ok(video.capabilities.includes('Image to video'));
  assert.deepEqual(video.outputs, ['video']);
  assert.match(video.integration, /generation not connected/);
  assert.match(video.commercialUse, /Unverified/);
  assert.ok([...reasoning.recommendedTasks, ...image.recommendedTasks, ...video.recommendedTasks]
    .every(id => aiTasks.some(task => task.id === id)));
});

test('unknown models and local variants are not assigned invented capabilities', () => {
  for (const model of ['unverified-vision-pro', 'constructor', 'unknown']) {
    const item = describe('ollama', model);
    assert.equal(item.evidence, 'Unverified model capabilities');
    assert.deepEqual(item.capabilities, []);
    assert.deepEqual(item.inputs, []);
    assert.deepEqual(item.recommendedTasks, []);
    assert.match(item.bestFor, /unverified/);
  }
  assert.deepEqual(describe('ollama', 'openai/gpt-oss-120b').recommendedTasks, []);
});

test('OpenRouter variants use catalog modalities without becoming media inference routes', async () => {
  const service = createAIService({ OPENROUTER_API_KEY: 'fake', OPENROUTER_FREE_TIER_CONFIRMED: 'true', OPENROUTER_FREE_TIER_CONFIRMED_ON: today }, async () => Response.json({ data: [
    { id: 'provider/model:free', pricing: { prompt: '0', completion: '0' }, architecture: { input_modalities: ['text', 'image', 'image', 'invented'], output_modalities: ['text'] }},
    { id: 'provider/model', pricing: { prompt: '0.1', completion: '0.2' }, architecture: { input_modalities: ['text'], output_modalities: ['text'] }},
    { id: 'provider/image:free', pricing: { prompt: '0', completion: '0' }, architecture: { input_modalities: ['text'], output_modalities: ['image'] }}
  ] }));
  const models = await service.listModels('openrouter');
  assert.equal(models.length, 1);
  assert.equal(models[0].id, 'provider/model:free');
  assert.deepEqual(models[0].inputs, ['text', 'image']);
  assert.deepEqual(models[0].outputs, ['text']);
  assert.ok(models[0].capabilities.includes('Image understanding'));
  assert.equal(models[0].evidence, 'Provider catalog metadata');
  assert.match(models[0].integration, /Text-only/);
  await assert.rejects(service.listModels('openrouter', 'image'), /does not support/);
});

test('FreeLLMAPI native profile reuse retains the exact qualified execution ID', () => {
  const item = describe('freellmapi', 'groq:openai/gpt-oss-20b');
  assert.equal(item.id, 'groq:openai/gpt-oss-20b');
  assert.ok(item.capabilities.includes('Reasoning'));
  assert.equal(item.cost, 'Local free-only gateway');
  assert.equal(describe('freellmapi', 'ollama:openai/gpt-oss-20b').evidence, 'Unverified model capabilities');
});

test('deprecated NVIDIA candidates warn without recommending new assignments', () => {
  const item = describe('nvidia', 'minimaxai/minimax-m3');
  assert.match(item.note, /deprecated/i);
  assert.deepEqual(item.recommendedTasks, []);
});
