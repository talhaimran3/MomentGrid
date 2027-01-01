import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

let server, Dashboard;
before(async () => {
  server = await createServer({ root: fileURLToPath(new URL('../', import.meta.url)), server: { middlewareMode: true, ws: false, hmr: false, watch: null }, appType: 'custom' });
  Dashboard = (await server.ssrLoadModule('/src/features/github/BillingDashboard.jsx')).default;
});
after(async () => { await server?.close(); });

function render(usage, busy = false) {
  return renderToStaticMarkup(createElement(Dashboard, { usage, busy, manual: {}, plans: {} }));
}

test('billing dashboard renders reported storage, prebuilds, projection and accessibility labels', () => {
  const html = render({
    billingAccount: 'fixture', billingStatus: 'available',
    codespacesStorage: { status: 'available', usedGbMonth: 13, remainingGbMonth: 2, allowanceGbMonth: 15, percentUsed: 86.667, breakdown: [{ sku: 'codespaces_prebuild_storage', usedGbMonth: 3 }] },
    codespacesCompute: { status: 'available', usedCoreHours: 42, allowanceCoreHours: 120, remainingCoreHours: 78, percentUsed: 35 },
    trend: { status: 'available', days: [{ date: '2027-01-01', usedGbMonth: null }, { date: '2027-01-02', usedGbMonth: 0.5, partial: true }], projection: { projectedGbMonth: 18 } },
    rate: { core: { remaining: 2, limit: 5000 } }
  });
  for (const label of ['Prebuild storage', '86.667% used', 'High usage', 'Projected month-end storage', 'last 3 complete days', 'gh-trend-missing', '(partial)', 'Low allowance', 'Authentication diagnostics', 'role="meter"']) assert.ok(html.includes(label), label);
});

test('denied or missing billing does not render a fabricated zero meter or forecast', () => {
  const html = render({ billingAccount: 'fixture', billingStatus: 'denied', billingError: 'Enable Plan: Read-only' });
  assert.ok(html.includes('Enable Plan: Read-only'));
  assert.ok(html.includes('Awaiting verified usage'));
  assert.ok(html.includes('Needs 3 consecutive reported days'));
  assert.ok(!html.includes('role="meter"'));
  assert.ok(!html.includes('0% used'));
  assert.ok(render(null, true).includes('Working…'));
});

test('unknown storage units and absent compute rows are explicitly displayed', () => {
  const html = render({
    billingStatus: 'unsupported_unit',
    codespacesStorage: { status: 'unsupported_unit', allowanceGbMonth: 15, unsupportedUnits: ['gigabyte-hours'] },
    codespacesCompute: { status: 'no_data', allowanceCoreHours: 120 }
  });
  assert.ok(html.includes('gigabyte-hours'));
  assert.ok(html.includes('No compute line items reported'));
  assert.ok(html.includes('120 core-hours'));
  assert.ok(!html.includes('role="meter"'));
});
