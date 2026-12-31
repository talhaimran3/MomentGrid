import test from 'node:test';
import assert from 'node:assert/strict';
import { rankingDefaults, rankingRows, rankingRowFont } from '../src/features/editor/studio-tools.js';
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
  for (const [key, value] of [['outlineWidth', -1], ['outlineWidth', 13], ['outlineColor', 'red:movie'],
    ['outlineOpacity', 101], ['listAlign', 'bottom'], ['outlineColor', null]]) {
    const bad = structuredClone(doc);
    bad.design.ranking[key] = value;
    assert.throws(() => validateDocument(bad));
  }
  for (const key of ['outlineWidth','outlineColor','outlineOpacity','listAlign']) delete doc.design.ranking[key];
  assert.equal(validateDocument(doc), 0);
});
