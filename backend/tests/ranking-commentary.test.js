import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRankingCommentaryPrompt, parseRankingCommentary } from '../src/services/ranking-commentary.js';

const clips = [
  { clipId: 'clip-a', rank: 1, label: 'Unexpected landing', caption: '', transcript: 'The parachute opened just in time.' },
  { clipId: 'clip-b', rank: 2, label: 'Funny reaction', caption: 'Nobody saw that coming.', transcript: '' }
];

test('ranking commentary prompt uses only supplied context and requires one response per ranked clip', () => {
  const prompt = buildRankingCommentaryPrompt(clips);
  assert.match(prompt, /truthful/);
  assert.match(prompt, /Do not invent visual events/);
  assert.match(prompt, /clip-a/);
  assert.match(prompt, /clip-b/);
  assert.throws(() => buildRankingCommentaryPrompt([]), /between 1 and 20/);
  assert.throws(() => buildRankingCommentaryPrompt([{ clipId: 'empty', rank: 1 }]), /Add a clip label or caption/);
  assert.throws(() => buildRankingCommentaryPrompt(Array.from({ length: 21 }, (_, i) => ({
    clipId: 'clip-' + i, rank: i + 1, transcript: 'Context'
  }))), /between 1 and 20/);
});

test('ranking commentary parser accepts a complete ordered response', () => {
  const result = parseRankingCommentary(JSON.stringify({
    hook: 'These moments get more surprising.',
    clips: [
      { clipId: 'clip-a', commentary: 'That landing was closer than expected.' },
      { clipId: 'clip-b', commentary: 'And that reaction says it all.' }
    ]
  }), clips);
  assert.equal(result.hook, 'These moments get more surprising.');
  assert.deepEqual(result.clips.map(item => item.clipId), ['clip-a', 'clip-b']);
  assert.deepEqual(result.clips.map(item => item.rank), [1, 2]);
});

test('ranking commentary parser rejects missing, duplicate, reordered and oversized responses', () => {
  const response = value => JSON.stringify(value);
  assert.throws(() => parseRankingCommentary('not json', clips));
  assert.throws(() => parseRankingCommentary(response({ hook: 'Hook', clips: [
    { clipId: 'clip-a', commentary: 'First' }
  ] }), clips));
  assert.throws(() => parseRankingCommentary(response({ hook: 'Hook', clips: [
    { clipId: 'clip-a', commentary: 'First' },
    { clipId: 'clip-a', commentary: 'Duplicate' }
  ] }), clips));
  assert.throws(() => parseRankingCommentary(response({ hook: 'Hook', clips: [
    { clipId: 'clip-b', commentary: 'Second' },
    { clipId: 'clip-a', commentary: 'First' }
  ] }), clips));
  assert.throws(() => parseRankingCommentary(response({ hook: 'Hook', clips: [
    { clipId: 'clip-a', commentary: 'x'.repeat(181) },
    { clipId: 'clip-b', commentary: 'Second' }
  ] }), clips));
});
