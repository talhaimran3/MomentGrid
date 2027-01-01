import test from 'node:test';
import assert from 'node:assert/strict';
import { rankingPreset, rankingDisplayRows, rankingWarnings, teaserClip, orderRanks, fillClipTransform, needsRankingCountdown, rankingRows, videoFrame } from '../src/features/editor/studio-tools.js';

const clips = [{id:'one', rank:1, start:2, end:5}, {id:'two', rank:2, start:0, end:4}, {id:'three', rank:3, start:0, end:2}];
test('templates put rank labels above the complete source frame and preserve title placement', () => {
  for (const layout of ['countdown', 'active']) {
    const preset = rankingPreset({titleX:51}, layout);
    assert.equal(preset.layout, layout);
    const design = { ranking: preset, ratio: '9:16' };
    const frame = videoFrame(design, 'Ranking Videos', clips[0]);
    assert.equal(frame.fit, 'contain');
    assert.ok(frame.top > rankingRows(preset, design.ratio, 5).bottom);
    assert.equal(frame.top + frame.height, 100);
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
test('export detects a needed reorder and warns about unsafe overlay positions', () => {
  const design = {ranking: rankingPreset({}, 'active')};
  assert.equal(needsRankingCountdown(clips), true);
  assert.equal(needsRankingCountdown(orderRanks(clips,'countdown')), false);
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
