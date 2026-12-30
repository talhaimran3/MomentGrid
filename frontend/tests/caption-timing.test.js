import test from 'node:test';
import assert from 'node:assert/strict';
import { syncCaptions, detachRetimed, groupWords } from '../src/features/editor/caption-timing.js';

const clip = { id: 'a', start: 4, end: 8, speed: 2 };
const word = { id: 'w', sourceClipId: 'a', sourceStart: 5, sourceEnd: 7, text: 'one' };
const manual = { start: 5, end: 6 };

test('move, trim, speed and delete leave manual tracks independent', () => {
  const clips = [{id:'b', start:0, end:3}, {...clip, start:6}];
  const [mapped, fixed] = syncCaptions([word, manual], clips);
  assert.equal(mapped.start, 3);
  assert.equal(mapped.end, 3.5);
  assert.equal(fixed, manual);
  assert.deepEqual(syncCaptions([mapped, manual], []), [manual]);
});

test('a split word follows both halves, including reversed order', () => {
  const pair = [{...clip,end:6}, {...clip,id:'b',start:6}];
  const words = syncCaptions([word], pair, pair);
  assert.notEqual(words[0].id, words[1].id);
  assert.deepEqual(words.map(t => [t.start,t.end]), [[0.5,1],[1,1.5]]);
  const moved = syncCaptions(words, pair.reverse());
  assert.deepEqual(moved.map(t => t.start), [1.5,0]);
  assert.equal(groupWords(moved,'phrase').length,2);
});

test('manual retiming detaches, spelling corrections stay linked', () => {
  const [edited, moved] = detachRetimed([word], [{...word,text:'two'}, {...word,start:1}]);
  assert.equal(edited.sourceClipId,'a');
  assert.equal(moved.sourceClipId,undefined);
});

test('generated project-timed captions group by source job without clip links', () => {
  const generated = [
    { id: 'g1', kind: 'Captions', sourceJob: 'voice-job', start: 0, end: 0.3, text: 'Hello' },
    { id: 'g2', kind: 'Captions', sourceJob: 'voice-job', start: 0.31, end: 0.6, text: 'there' },
    { id: 'g3', kind: 'Captions', sourceJob: 'other-job', start: 0.62, end: 0.9, text: 'Again' }
  ];
  assert.equal(groupWords(generated, 'phrase').length, 2);
  assert.equal(groupWords(generated, 'word').length, 3);
});
