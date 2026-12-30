import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement } from 'react';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

let server;
let UsageLine;
let ProviderQuota;

before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom'
  });
  const module = await server.ssrLoadModule('/src/features/settings/AIUsageView.jsx');
  UsageLine = module.UsageLine;
  ProviderQuota = module.ProviderQuota;
});

after(async () => { await server?.close(); });

test('provider-reported quota ring uses the remaining account balance', () => {
  const html = renderToStaticMarkup(createElement(UsageLine, {
    label: 'OpenRouter',
    usage: { tokens: 40, requests: 3, unreported: 0, input: 25, output: 15 },
    requestLimit: 50,
    requestRemaining: 37,
    detail: 'Live provider snapshot'
  }));
  assert.ok(html.includes('37 provider-reported requests remaining of 50 per day'));
  assert.ok(html.includes('--usage:26%'));
  assert.ok(html.includes('Live provider snapshot'));
});

test('documented shared allowance is shown as MomentGrid-only estimate', () => {
  const html = renderToStaticMarkup(createElement(UsageLine, {
    label: 'Requesty',
    usage: { tokens: 100, requests: 25, unreported: 0, input: 60, output: 40 },
    requestLimit: 200,
    detail: 'Documented shared pool; estimate counts MomentGrid calls only'
  }));
  assert.ok(html.includes('175 MomentGrid-tracked attempts remaining of 200 per day'));
  assert.ok(html.includes('--usage:13%'));
  assert.ok(html.includes('estimate counts MomentGrid calls only'));
});

test('Groq quota display supports both daily request and per-minute token headers', () => {
  const html = renderToStaticMarkup(createElement(ProviderQuota, {
    event: {
      quota: {
        source: 'Groq response headers',
        metrics: [
          { unit: 'requests/day', limit: 100, remaining: 70, source: 'Groq response headers', observedAt: '2026-12-30T00:00:00.000Z' },
          { unit: 'tokens/minute', limit: 1000, remaining: 800, source: 'Groq response headers', observedAt: '2026-12-30T00:00:00.000Z' }
        ]
      }
    }
  }));
  assert.ok(html.includes('70 / 100 requests/day remaining'));
  assert.ok(html.includes('800 / 1,000 tokens/minute remaining'));
  assert.ok(html.includes('Groq response headers'));
});
