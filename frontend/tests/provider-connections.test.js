import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

let server;
let Connections;
let api;
before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    appType: 'custom'
  });
  Connections = (await server.ssrLoadModule('/src/features/settings/ConnectionsPage.jsx')).default;
  api = await server.ssrLoadModule('/src/api/ai.js');
});
after(async () => { await server?.close(); });

test('Connections uses the three-section layout and starts with AI management', () => {
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Connections)));
  for (const label of ['AI providers', 'Platform accounts', 'Infrastructure &amp; services', 'AI provider connections', 'Refreshing…']) assert.ok(html.includes(label), label);
  assert.ok(!html.includes('YouTube channel'));
  assert.ok(!html.includes('app-shell'));
});

test('configuration API submits keys only in authenticated JSON mutations with a CSRF header', async () => {
  const old = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return Response.json({ managed: true, providers: [] });
  };
  try {
    await api.getAIConfiguration();
    await api.updateAIConfiguration('gemini', { action: 'save', apiKey: 'fixture-secret', revision: null }, 'fixture-csrf');
    assert.ok(calls[0].url.endsWith('/configuration'));
    assert.equal(calls[0].options.body, undefined);
    assert.ok(calls[1].url.endsWith('/configuration/gemini'));
    assert.ok(!calls[1].url.includes('fixture-secret'));
    assert.equal(calls[1].options.method, 'POST');
    assert.equal(calls[1].options.credentials, 'include');
    assert.equal(calls[1].options.cache, 'no-store');
    assert.equal(calls[1].options.headers['X-MomentGrid-AI'], 'fixture-csrf');
    assert.equal(JSON.parse(calls[1].options.body).apiKey, 'fixture-secret');
  } finally { globalThis.fetch = old; }
});
