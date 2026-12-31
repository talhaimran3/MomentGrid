import test from 'node:test';
import assert from 'node:assert/strict';
import { applyRankingRecommendations, rankingResultMatches } from '../src/features/editor/ranking-recommendations.js';
import { commitStudioHistory, undoStudioHistory, redoStudioHistory } from '../src/features/editor/studio-history.js';

const present = { title: 'Original', clips: [
  { id: 'intro', assetId: 'i', role: 'intro', start: 0, end: 1 },
  { id: 'a', assetId: 'a1', rank: 1, start: 0, end: 5, label: 'Original A', volume: 80 },
  { id: 'b', assetId: 'b1', rank: 2, start: 5, end: 10 },
  { id: 'outro', assetId: 'o', role: 'outro', start: 0, end: 1 }
], tracks: [
  { id: 't', kind: 'Captions', sourceClipId: 'a', sourceStart: 2, sourceEnd: 3, start: 3, end: 4 },
  { id: 'audio', kind: 'Audio', start: 0, end: 12 }
] };
const result = { title: 'New title', clips: [
  { clipId: 'a', assetId: 'a1', start: 0, end: 5, trimStart: 1, trimEnd: 4, rank: 2, label: 'New A', caption: 'Caption A' },
  { clipId: 'b', assetId: 'b1', start: 5, end: 10, trimStart: 6, trimEnd: 9, rank: 1, label: 'New B', caption: 'Caption B' }
] };

test('individual label, caption and title recommendations do not change unrelated state', () => {
  const next = applyRankingRecommendations(present, result, { clips: { a: ['caption'] }, title: true });
  assert.equal(next.title, 'New title');
  assert.equal(next.clips[1].caption, 'Caption A');
  assert.equal(next.clips[1].label, 'Original A');
  assert.equal(next.clips[1].start, 0);
  assert.equal(next.clips[1].rank, 1);
  assert.equal(next.tracks, present.tracks);
  assert.equal(present.clips[1].caption, undefined);
});

test('bulk apply preserves intro/outro and clip settings, retimes linked captions, and undoes/redoes atomically', () => {
  const { timingChanged, independentTracks, outsideTimeline, ...next } =
    applyRankingRecommendations(present, result, { title: true, order: true, allClips: true });
  assert.equal(timingChanged, true);
  assert.equal(independentTracks, true);
  assert.equal(outsideTimeline, true);
  assert.deepEqual(next.clips.map(clip => clip.id), ['intro', 'a', 'b', 'outro']);
  assert.equal(next.clips[1].rank, 2);
  assert.equal(next.clips[2].rank, 1);
  assert.equal(next.clips[1].volume, 80);
  assert.equal(next.clips[1].start, 1);
  assert.equal(next.tracks[0].start, 2);
  assert.equal(next.tracks[0].end, 3);
  assert.equal(next.tracks[1], present.tracks[1]);
  const initial = { past: [], present, future: [] };
  const applied = commitStudioHistory(initial, next);
  assert.equal(applied.past.length, 1);
  const undone = undoStudioHistory(applied, 20);
  assert.deepEqual(undone.present, present);
  assert.deepEqual(redoStudioHistory(undone, 20).present, next);
  assert.equal(rankingResultMatches(next.clips, result), true);
});

test('rejects stale/replaced sources, invalid trims and duplicate ranks without mutating editor', () => {
  const stale = { ...present, clips: present.clips.map(clip => clip.id === 'a' ? { ...clip, assetId: 'changed' } : clip) };
  assert.throws(() => applyRankingRecommendations(stale, result, { title: true }), /changed/);
  const invalid = { ...result, clips: [{ ...result.clips[0], trimStart: -1 }, result.clips[1]] };
  assert.throws(() => applyRankingRecommendations(present, invalid, { allClips: true }), /Trim/);
  const duplicate = { ...result, clips: [{ ...result.clips[0], rank: 1 }, result.clips[1]] };
  assert.throws(() => applyRankingRecommendations(present, duplicate, { order: true }), /ranks/);
  assert.equal(present.title, 'Original');
});

test('the applied title, clips and linked caption times remain saveable in the existing document schema', async () => {
  const { randomUUID } = await import('node:crypto');
  const { validateDocument } = await import('../../backend/src/services/studio-document.js');
  const clipId = randomUUID(), assetId = randomUUID();
  const original = { title: 'Original', clips: [{ id: clipId, assetId, rank: 1, start: 0, end: 5 }],
    tracks: [{ id: randomUUID(), kind: 'Captions', text: 'text', sourceClipId: clipId, sourceStart: 2, sourceEnd: 3, start: 2, end: 3 }] };
  const recommendation = { title: 'Edited title', clips: [{ clipId, assetId, rank: 1, start: 0, end: 5, trimStart: 1, trimEnd: 4, label: 'Edited label', caption: 'Edited caption' }] };
  const next = applyRankingRecommendations(original, recommendation, { title: true, order: true, allClips: true });
  const doc = { name: 'Saved project', folder: 'Rankings', mode: 'Ranking Videos', script: '',
    assets: [{ id: assetId, name: 'source.mp4', kind: 'video', duration: 5 }],
    clips: next.clips, tracks: next.tracks, design: { ratio: '9:16', fit: 'contain', background: '#000000',
      textColor: '#ffffff', title: next.title, caption: '', watermark: '', fontSize: 48, volume: 100, muted: false } };
  assert.equal(validateDocument(doc), 3);
  assert.equal(JSON.parse(JSON.stringify(doc)).design.title, 'Edited title');
});
