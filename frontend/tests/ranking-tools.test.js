import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement } from 'react';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { rankingDefaults, rankingListBounds } from '../src/features/editor/studio-tools.js';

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
  const design = { title: 'Top moments', ranking: { ...rankingDefaults, labelFont: 'serif' } };
  const props = {
    clips: [{ id: 'clip-1', assetId: 'asset-1', start: 0, end: 3, rank: 1, label: 'First' }],
    assets: [{ id: 'asset-1', name: 'Sample.mp4', kind: 'video', duration: 12 }],
    selectedId: 'clip-1',
    onSelect: () => {}, onPatch: () => {}, onRank: () => {}, onReorder: () => {}, onOrder: () => {},
    onTrim: () => {},
    design, setDesign: () => {}, duration: 3,
    job: { kind: 'ranking-commentary', state: 'completed', result: { hook: 'Test hook', clips: [], evidence: 'Test evidence' } }
  };
  const safeHtml = renderToStaticMarkup(createElement(RankingTools, props));
  assert.ok(safeHtml.includes('Keep rank labels above footage and captions'));
  assert.match(safeHtml, /Rank label font<select[^>]*>[^]*?<option value="serif" selected="">Serif<\/option>/);
  assert.match(safeHtml, /Title and highlight font<select[^>]*><option value="sans-serif" selected="">Sans serif<\/option>/);
  assert.match(safeHtml, /In \(seconds\)<input[^>]*name="trimIn"[^>]*value="0"/);
  assert.match(safeHtml, /Out \(seconds\)<input[^>]*name="trimOut"[^>]*value="3"/);
  assert.ok(safeHtml.includes('Apply trim'));
  const savingHtml = renderToStaticMarkup(createElement(RankingTools, { ...props, editBusy: true }));
  assert.match(savingHtml, /<button class="studio-button" type="submit">Apply trim<\/button>/);
  const loadingHtml = renderToStaticMarkup(createElement(RankingTools, {
    ...props, editBusy: true, trimLockReason: 'Wait for the import'
  }));
  assert.match(loadingHtml, /Wait for the import/);
  assert.match(loadingHtml, /<button class="studio-button" type="submit" disabled="">Apply trim<\/button>/);
  assert.doesNotMatch(loadingHtml, /<input[^>]*name="trim(?:In|Out)"[^>]*disabled/);
  assert.ok(!safeHtml.includes('Rank list position'));
  const html = renderToStaticMarkup(createElement(RankingTools, {
    ...props, design: { ...design, ranking: { ...design.ranking, captionSafe: false } }
  }));
  for (const label of [
    'Rank list position', 'Above video', 'Below video', 'Over video',
    'Custom (set top and bottom)', 'Rank list left', 'Rank list right',
    'Rank list spacing', 'Video top', 'Video bottom', 'Video left', 'Video right',
    'Video height', 'Ranking video fit', 'AI hook and clip commentary',
    'Generate hook and commentary', 'Generate local Piper voiceover'
  ]) assert.ok(html.includes(label), label);
  assert.ok(html.includes('Clip / project default'));
});

test('rank list placement follows the video and preserves legacy custom bounds', () => {
  assert.deepEqual(rankingListBounds({ ...rankingDefaults }), {
    position: 'above-video', top: 13, bottom: 43
  });
  assert.deepEqual(rankingListBounds({ ...rankingDefaults, listPosition: 'below-video' }), {
    position: 'below-video', top: 97, bottom: 100
  });
  assert.deepEqual(rankingListBounds({ ...rankingDefaults, listPosition: 'over-video' }), {
    position: 'over-video', top: 43, bottom: 97
  });
  assert.deepEqual(rankingListBounds({ ...rankingDefaults, listPosition: 'custom', listTop: 20, listBottom: 55 }), {
    position: 'custom', top: 20, bottom: 55
  });
  assert.deepEqual(rankingListBounds({
    videoTop: 43, videoHeight: 54, listTop: 13, listBottom: 60
  }), {
    position: 'custom', top: 13, bottom: 60
  });
  assert.deepEqual(rankingListBounds({
    ...rankingDefaults, videoTop: 10, listPosition: 'above-video'
  }), {
    position: 'above-video', top: 9, bottom: 10
  });
});
