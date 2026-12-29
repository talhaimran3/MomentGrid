import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestMoments, parseMomentOrder } from '../src/services/moments.js';
test('speech candidates are bounded, source-relative and AI cannot invent timestamps', () => {
  const candidates = suggestMoments([{start:0,end:12,text:'A beginning'},{start:12,end:25,text:'An ending'},{start:30,end:90,text:'Another story'}], 100, 150);
  assert.deepEqual(candidates.map(c=>[c.start,c.end]),[[100,125],[130,150]]);
  const order = parseMomentOrder('[{"id":2,"reason":"Coherent story","start":999}]',candidates);
  assert.equal(order[0].start,130);
  assert.throws(()=>parseMomentOrder('[{"id":99,"reason":"Invalid"}]',candidates));
  assert.throws(()=>parseMomentOrder('[{"id":1,"reason":"A"},{"id":1,"reason":"B"}]',candidates));
});
