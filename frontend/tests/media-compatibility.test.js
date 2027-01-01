import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectMp4Video, needsCompatiblePreview, previewSource, shouldQueuePreview } from '../src/features/editor/media-compatibility.js';

function box(type, ...parts) {
  const size = 8 + parts.reduce((sum, part) => sum + part.length, 0);
  const header = Buffer.alloc(8);
  header.writeUInt32BE(size);
  header.write(type, 4);
  return Buffer.concat([header, ...parts]);
}
function fileWithCodec(codec) {
  const movie = Buffer.alloc(20);
  movie.writeUInt32BE(1000, 12);
  movie.writeUInt32BE(63000, 16);
  const handler = Buffer.alloc(12);
  handler.write('vide', 8);
  const entry = Buffer.alloc(78);
  entry.writeUInt16BE(720, 24);
  entry.writeUInt16BE(1280, 26);
  const stsd = Buffer.alloc(8);
  stsd.writeUInt32BE(1, 4);
  return new Blob([box('ftyp', Buffer.from('isom')), box('mdat', Buffer.alloc(8)),
    box('moov', box('mvhd', movie), box('trak', box('mdia', box('hdlr', handler),
      box('minf', box('stbl', box('stsd', stsd, box(codec, entry)))))))]);
}
test('detects HEVC metadata without browser decoding and prefers a compatible preview', async () => {
  assert.deepEqual(await inspectMp4Video(fileWithCodec('hvc1')), { duration: 63, width: 720, height: 1280, codec: 'hevc' });
  assert.equal((await inspectMp4Video(fileWithCodec('avc1'))).codec, 'h264');
  assert.equal(await inspectMp4Video(new Blob(['invalid'])), null);
  assert.equal(needsCompatiblePreview('hevc'), true);
  assert.equal(needsCompatiblePreview('h264'), false);
  assert.equal(previewSource({ url: 'original', proxyUrl: 'proxy' }), 'proxy');
});
test('automatic preview generation is limited to unprocessed video sources', () => {
  const video = { kind: 'video', codec: 'hevc', duration: 63 };
  assert.equal(shouldQueuePreview(video, false), true);
  assert.equal(shouldQueuePreview({ kind: 'video', codec: 'h264', duration: 20 }, true), true);
  assert.equal(shouldQueuePreview({ kind: 'video', codec: 'h264', duration: 20 }, false), false);
  for (const state of ['waiting', 'active', 'failed', 'cancelled', 'completed']) {
    assert.equal(shouldQueuePreview({ ...video, proxyState: state }, true), false);
  }
  assert.equal(shouldQueuePreview({ ...video, proxyUrl: 'proxy' }, true), false);
  assert.equal(shouldQueuePreview({ ...video, duration: 601 }, true), false);
  assert.equal(shouldQueuePreview({ kind: 'image' }, true), false);
});
