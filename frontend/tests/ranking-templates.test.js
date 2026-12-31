import test from 'node:test';
import assert from 'node:assert/strict';
import { rankingPreset, rankingDisplayRows, rankingWarnings, teaserClip, orderRanks, fillClipTransform } from '../src/features/editor/studio-tools.js';

const clips = [{id:'one', rank:1, start:2, end:5}, {id:'two', rank:2, start:0, end:4}, {id:'three', rank:3, start:0, end:2}];
test('templates use full-screen cover and preserve manual title color settings', () => {
  for (const layout of ['countdown', 'active']) {
    const preset = rankingPreset({titleX:51}, layout);
    assert.equal(preset.layout, layout);
    assert.equal(preset.videoFit, 'cover');
    assert.equal(preset.videoHeight, 100);
    assert.equal(preset.titleX, 51);
    assert.equal(preset.safeZones, true);
  }
});
test('countdown rows descend, active mode renders only current rank, legacy is unchanged', () => {
  assert.deepEqual(rankingDisplayRows(clips, 'countdown').map(c=>c.rank), [3,2,1]);
  assert.deepEqual(rankingDisplayRows(clips, 'active', 'two').map(c=>c.rank), [2]);
  assert.deepEqual(rankingDisplayRows(clips, 'legacy').map(c=>c.rank), [1,2,3]);
  assert.deepEqual(orderRanks(clips,'countdown').map(c=>c.rank), [3,2,1]);
});
test('quality warnings identify ascending order and unsafe overlay positions', () => {
  const design = {ranking: rankingPreset({}, 'active')};
  assert.ok(rankingWarnings(design, clips, []).some(w=>w.includes('countdown')));
  assert.deepEqual(rankingWarnings(design, orderRanks(clips,'countdown'), []), []);
  design.ranking.listRight = 0;
  assert.ok(rankingWarnings(design, clips, []).some(w=>w.includes('safe zone')));
});
test('teaser is a bounded copy, never changes source, and reset clears zoom animation', () => {
  const result = teaserClip(clips[0], 1, 1, 'intro');
  assert.deepEqual([result.start,result.end,result.role,result.rank,result.teaser], [3,4,'intro',undefined,true]);
  assert.equal(clips[0].start,2);
  assert.equal(teaserClip(clips[0],2.9,1,'intro'),null);
  assert.equal(fillClipTransform().zoomEnd,undefined);
});
