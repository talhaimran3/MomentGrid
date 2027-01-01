import assert from 'node:assert/strict';
import test from 'node:test';
import { positionAfterTrim, watchVideoBoundary } from '../src/features/editor/preview-playback.js';

test('a trim keeps the same source frame when it remains inside the clip', () => {
  assert.equal(positionAfterTrim(12, 10, 15), 2);
  assert.equal(positionAfterTrim(9, 10, 15), 0);
  assert.equal(positionAfterTrim(15, 10, 15), 0);
  assert.equal(positionAfterTrim(16, 10, 15), 0);
});

test('the preview stops at the first playback check past the out-point', t => {
  const schedule = globalThis.requestAnimationFrame;
  const cancel = globalThis.cancelAnimationFrame;
  t.after(() => {
    globalThis.requestAnimationFrame = schedule;
    globalThis.cancelAnimationFrame = cancel;
  });
  let frame;
  globalThis.requestAnimationFrame = callback => { frame = callback; return 1; };
  globalThis.cancelAnimationFrame = () => { frame = undefined; };
  const video = { currentTime: 1.1, paused: false, seeking: false };
  const ended = [];
  const stop = watchVideoBoundary(video, 1.12, item => ended.push(item.currentTime));
  frame();
  video.seeking = true;
  video.currentTime = 1.13;
  frame();
  assert.deepEqual(ended, []);
  video.seeking = false;
  frame();
  assert.deepEqual(ended, [1.13]);
  stop();
  assert.equal(frame, undefined);
});
