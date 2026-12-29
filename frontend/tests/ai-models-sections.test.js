import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import { aiProviders, aiTasks } from '../../backend/src/services/ai.js';
import { accessLabels, getAIProviderDirectory } from '../../backend/src/services/ai-directory.js';
import { buildCatalogue, combineProviders, catalogueKey } from '../src/features/settings/ai-models-catalogue.js';

let server;
let sections;
before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    appType: 'custom'
  });
  sections = await server.ssrLoadModule('/src/features/settings/AIModelSections.jsx');
});
after(async () => { await server?.close(); });

const adapters = aiProviders({});
const providers = combineProviders({ providers: adapters, directory: getAIProviderDirectory(adapters) });
const entries = buildCatalogue(providers);
const common = { providers, entries, labels: accessLabels, tasks: aiTasks, live: {}, busy: '' };
function render(component, props = {}) {
  return renderToStaticMarkup(createElement(sections[component], { ...common, ...props }));
}

test('catalogue exposes all filters and exact FreeLLMAPI model details', () => {
  const html = render('CatalogueView', { filters: { ...sections.emptyFilters, provider: 'freellmapi' }, activeTaskId: 'titles', selectedKey: catalogueKey('freellmapi', 'groq:openai/gpt-oss-120b') });
  for (const label of ['Search models', 'Model category', 'Capability', 'Access / pricing', 'Availability', 'Recommendation task', 'groq:openai/gpt-oss-120b', 'Assign to task']) assert.ok(html.includes(label), label);
  assert.ok(!html.includes('Open text diagnostic'));
});

test('connections retain FreeLLMAPI setup and disabled direct OpenAI', () => {
  const html = render('ConnectionsView');
  for (const label of ['FreeLLMAPI', 'FREELLMAPI_ALLOWED_MODELS', 'NVIDIA NIM', 'Disabled', 'OpenAI', 'Setup required']) assert.ok(html.includes(label), label);
  assert.ok(!html.includes('Load eligible text models'));
});

test('assignments expose every task and retain existing planning metadata', () => {
  const html = render('TaskAssignmentsView', { saved: { titles: { provider: 'freellmapi', model: 'groq:openai/gpt-oss-120b', planningOnly: true } }, taskId: 'titles', providerId: 'freellmapi', modelId: 'groq:openai/gpt-oss-120b' });
  for (const task of aiTasks) assert.ok(html.includes(task.name.replaceAll('&', '&amp;')), task.name);
  assert.ok(html.includes('Planning preference only'));
  assert.ok(html.includes('Save preference'));
});

test('diagnostics cannot run without an explicitly loaded eligible text model', () => {
  const html = render('DiagnosticsView', { providerId: 'gemini', modelId: 'gemini-3.1-flash-lite', history: [] });
  assert.match(html, /<button[^>]*disabled=""[^>]*>Run text diagnostic/);
  assert.ok(html.includes('No model lists loaded or diagnostics run yet.'));
});

test('usage and fallback layout exposes measured data, ordered models and accessible switch notifications', async () => {
  const usage = await server.ssrLoadModule('/src/features/settings/AIUsageView.jsx');
  const html = renderToStaticMarkup(createElement(usage.default, { providers, entries, csrfToken: 'fixture', busy: '' }));
  for (const label of ["AI usage", 'Free-only fallback chain', 'Save chain and thresholds', 'Recent model activity', 'provider account balance']) assert.ok(html.includes(label), label);
  const events = [{ provider: 'gemini', model: 'gemini-model', status: 'failed', reason: 'Quota reached' }, { provider: 'groq', model: 'groq-model', status: 'running' }];
  const status = renderToStaticMarkup(createElement(usage.AttemptHistory, { attempts: events }));
  assert.match(status, /Switched to /);
  assert.match(status, /aria-live="polite"/);
  assert.match(status, /Quota reached/);
});
