import test from 'node:test';
import assert from 'node:assert/strict';
import { fullScreenRanking, fillClipTransform, framingWarnings, videoFrame, rankingListBounds } from '../src/features/editor/studio-tools.js';

const clip = { assetId: 'portrait' };
const assets = [{ id: 'portrait', width: 720, height: 1280 }];
const design = { ratio: '9:16', fit: 'contain' };

test('same aspect ratio fills the manual canvas without a warning', () => {
  assert.deepEqual(videoFrame(design, 'Manual Editing', clip), { left: 0, right: 0, top: 0, height: 100, fit: 'contain' });
  assert.deepEqual(framingWarnings(design, 'Manual Editing', [clip], assets), []);
});

test('legacy ranking retains its video band while the full-screen preset overlays the list', () => {
  assert.equal(videoFrame(design, 'Ranking Videos', clip).height, 54);
  assert.equal(framingWarnings(design, 'Ranking Videos', [clip], assets).length, 1);
  const ranking = fullScreenRanking({ activeColor: '#123456' });
  assert.equal(ranking.activeColor, '#123456');
  assert.deepEqual(videoFrame({ ...design, ranking }, 'Ranking Videos', clip), { left: 0, right: 0, top: 0, height: 100, fit: 'cover' });
  assert.deepEqual(rankingListBounds(ranking), { position: 'custom', top: 13, bottom: 43 });
  assert.deepEqual(framingWarnings({ ...design, ranking }, 'Ranking Videos', [clip], assets), []);
});

test('contain mismatches and displaced clips warn; fill clears cropping transforms', () => {
  const landscape = [{ id: 'portrait', width: 1280, height: 720 }];
  assert.equal(framingWarnings(design, 'Manual Editing', [clip], landscape).length, 1);
  const shifted = { ...clip, positionX: 35, rotation: 15, zoom: 1.8, cropEndX: 70 };
  assert.equal(framingWarnings(design, 'Manual Editing', [shifted], assets).length, 1);
  const filled = { ...shifted, ...fillClipTransform() };
  assert.equal(filled.positionX, 0);
  assert.equal(filled.rotation, 0);
  assert.equal(filled.cropEndX, undefined);
  assert.deepEqual(framingWarnings(design, 'Manual Editing', [filled], landscape), []);
});
