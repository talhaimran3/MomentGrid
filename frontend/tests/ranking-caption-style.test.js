import test from 'node:test';
import assert from 'node:assert/strict';
import { rankingDefaults, rankingRows, rankingRowFont, rankingListBounds, moveRankingList, moveRankingTitle, applyRankingDrag, rankingTitlePosition } from '../src/features/editor/studio-tools.js';
import { validateDocument } from '../../backend/src/services/studio-document.js';

test('ranking row positions scale against the short edge and fit the list area', () => {
  for (const ratio of ['9:16', '16:9', '1:1']) {
    const settings = { ...rankingDefaults, listSpacing: 0.5 };
    const rows = rankingRows(settings, ratio, 5);
    const aspectHeight = ratio === '9:16' ? 16 / 9 : ratio === '16:9' ? 9 / 16 : 1;
    assert.ok(rows.rowHeight * 5 + rows.gap * 4 <= (rows.bottom - rows.top) * aspectHeight);
    assert.ok(rows.fontSize <= settings.fontSize * rows.pixelScale);
    assert.equal(rankingRowFont(rows.fontSize, 90, '#1 Short'), rows.fontSize);
    assert.ok(rankingRowFont(rows.fontSize, 30, '#1 ' + 'Long name '.repeat(8)) < rows.fontSize);
  }
});

test('rank styling accepts valid values and rejects invalid filter inputs', () => {
  const doc = { name:'Ranking', script:'', mode:'Ranking Videos', assets:[], clips:[], tracks:[],
    design:{ratio:'9:16',fit:'contain',background:'#000000',textColor:'#ffffff',title:'',caption:'',
      watermark:'',fontSize:48,volume:100,muted:false,ranking:{...rankingDefaults}} };
  assert.equal(validateDocument(doc), 0);
  assert.equal(validateDocument({ ...doc, design: { ...doc.design, ranking: { ...doc.design.ranking, labelFont: 'serif' } } }), 0);
  for (const [key, value] of [['captionSafe', 'yes'], ['labelFont', 'invalid'], ['outlineWidth', -1], ['outlineWidth', 13], ['outlineColor', 'red:movie'],
    ['outlineOpacity', 101], ['listAlign', 'bottom'], ['outlineColor', null], ['titleX', 101], ['titleY', -1]]) {
    const bad = structuredClone(doc);
    bad.design.ranking[key] = value;
    assert.throws(() => validateDocument(bad));
  }
  for (const key of ['outlineWidth','outlineColor','outlineOpacity','listAlign','titleX','titleY']) delete doc.design.ranking[key];
  assert.equal(validateDocument(doc), 0);
});

test('dragging the ranking list retains its height, uses custom margins and stays inside the canvas', () => {
  const initial = { ...rankingDefaults, captionSafe: false };
  const before = rankingListBounds(initial);
  const patch = moveRankingList(initial, 20, 12);
  assert.equal(patch.listPosition, 'custom');
  assert.equal(patch.listLeft, 25);
  assert.equal(patch.listTop, 25);
  assert.equal(patch.listBottom - patch.listTop, before.bottom - before.top);
  for (const dx of [-150, 150]) for (const dy of [-150, 150]) {
    const moved = moveRankingList(initial, dx, dy);
    assert.ok(moved.listLeft >= 0 && moved.listRight >= 0 && moved.listLeft + moved.listRight <= 90);
    assert.ok(moved.listTop >= 0 && moved.listBottom <= 100 && moved.listBottom >= moved.listTop + 1);
  }
  const design = applyRankingDrag({ ranking: initial, title: 'Test' }, 'list', patch);
  assert.equal(design.title, 'Test');
  assert.deepEqual(rankingListBounds(design.ranking), {position:'custom',top:25,bottom:55});
});

test('dragging a legacy or styled title preserves its existing style and validates positions', () => {
  const legacy = {ranking:{...rankingDefaults, activeColor:'#ff0000'},title:'Example'};
  assert.deepEqual(rankingTitlePosition(legacy), {x:50,y:2.5});
  assert.deepEqual(rankingTitlePosition(legacy, true), {x:50,y:30});
  const position = moveRankingTitle(legacy, false, 14, 19);
  const result = applyRankingDrag(legacy, 'title', position);
  assert.deepEqual(position, {x:64,y:21.5});
  assert.equal(result.ranking.activeColor,'#ff0000');
  assert.equal(result.typography,undefined);
  assert.deepEqual(rankingTitlePosition(result), position);
  assert.deepEqual(rankingTitlePosition(applyRankingDrag(result,'title',{x:40})),{x:40,y:21.5});
  const styled = {typography:{x:45,y:10,stroke:4,font:'serif'}};
  const moved = applyRankingDrag(styled, 'title', moveRankingTitle(styled,false,250,250));
  assert.deepEqual(moved.typography,{x:100,y:90,stroke:4,font:'serif'});
  assert.deepEqual(rankingTitlePosition(applyRankingDrag(result,'title',{x:50,y:null}),true),{x:50,y:30});
});
