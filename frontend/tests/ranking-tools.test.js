import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement } from 'react';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { rankingDefaults } from '../src/features/editor/studio-tools.js';

let server;
let RankingTools;
before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom'
  });
  RankingTools = (await server.ssrLoadModule('/src/features/editor/RankingTools.jsx')).default;
});
after(async () => { await server?.close(); });

test('Ranking Tools exposes list and video layout controls', () => {
  const design = { title: 'Top moments', ranking: { ...rankingDefaults } };
  const html = renderToStaticMarkup(createElement(RankingTools, {
    clips: [{ id: 'clip-1', assetId: 'asset-1', start: 0, end: 3, rank: 1, label: 'First' }],
    assets: [{ id: 'asset-1', name: 'Sample.mp4' }],
    selectedId: 'clip-1',
    onSelect: () => {}, onPatch: () => {}, onRank: () => {}, onReorder: () => {}, onOrder: () => {},
    design, setDesign: () => {}, duration: 3
  }));
  for (const label of [
    'Rank list top', 'Rank list bottom', 'Rank list left', 'Rank list right',
    'Rank list spacing', 'Video top', 'Video bottom', 'Video left', 'Video right',
    'Video height', 'Ranking video fit', 'AI hook and clip commentary',
    'Generate hook and commentary', 'Generate local Piper voiceover'
  ]) assert.ok(html.includes(label), label);
  assert.ok(html.includes('Clip / project default'));
});
