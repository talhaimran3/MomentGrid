import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import jwt from 'jsonwebtoken';
import { createWorkspaceRouter, validatePlan } from '../src/routes/workspace.routes.js';
import { channelPerformance } from '../src/services/channel-performance.js';

test('plans reject unsafe links, incomplete review, invalid date and excess evidence', () => {
  const source = { url: 'https://example.org/source', evidence: 'A note', reviewed: false };
  assert.ok(validatePlan({ title: 'Idea', sources: [source] }));
  assert.equal(validatePlan({ title: 'Idea', status: 'ready', sources: [source] }), null);
  assert.equal(validatePlan({ title: 'Idea', sources: [{ ...source, url: 'javascript:alert(1)' }] }), null);
  assert.equal(validatePlan({ title: 'Idea', dueAt: 'invalid' }), null);
  assert.equal(validatePlan({ title: 'Idea', sources: Array(11).fill(source) }), null);
  assert.ok(validatePlan({ title: 'Idea', status: 'ready', sources: [{ ...source, reviewed: true }] }));
});

test('workspace routes require owner session and CSRF; media lookup cannot sign foreign asset', async () => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-very-long-for-workspace-route-tests';
  const db = {
    studioProject: { async findMany({ where }) { assert.equal(where.owner, 'talhatlh3@gmail.com'); return []; } },
    contentPlan: { async findMany({ where }) { assert.equal(where.owner, 'talhatlh3@gmail.com'); return []; }, async deleteMany({ where }) { assert.equal(where.owner, 'talhatlh3@gmail.com'); return { count: 0 }; } }
  };
  const app = express();
  app.use(express.json());
  app.use(createWorkspaceRouter(db, () => assert.fail('No signing')));
  const server = app.listen(0,'127.0.0.1');
  await new Promise(resolve => server.once('listening',resolve));
  const url = 'http://127.0.0.1:' + server.address().port;
  const cookie = 'mg_session=' + jwt.sign({ sub:'owner',email:'talhatlh3@gmail.com' },process.env.JWT_SECRET,{issuer:'momentgrid',audience:'momentgrid-app'});
  try {
    assert.equal((await fetch(url+'/media')).status,401);
    const data = await (await fetch(url+'/plans',{headers:{cookie}})).json();
    assert.ok(data.csrfToken);
    const headers = {cookie,'Content-Type':'application/json'};
    assert.equal((await fetch(url+'/plans/foreign',{method:'DELETE',headers,body:'{}'})).status,403);
    assert.equal((await fetch(url+'/plans/foreign',{method:'DELETE',headers:{...headers,'X-MomentGrid-Workspace':data.csrfToken},body:'{}'})).status,404);
    const id = '00000000-0000-0000-0000-000000000000';
    assert.equal((await fetch(url+'/media/'+id+'/'+id,{headers})).status,404);
  } finally {
    await new Promise(resolve=>server.close(resolve));
    if (previous === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previous;
  }
});
test('channel dashboard verifies connected identity and does not request analytics without scope', async () => {
  const connection = { channelId:'mine', scopes:'https://www.googleapis.com/auth/youtube.readonly' };
  const create = async () => ({ youtube:{ channels:{ async list(body) {
    assert.equal(body.mine,true);
    return {data:{items:[{id:'mine',statistics:{viewCount:'42',hiddenSubscriberCount:true}}]}};
  }} }, analytics:{reports:{query(){assert.fail('No analytics consent');}}} });
  const result = await channelPerformance(connection,create);
  assert.equal(result.views,'42');
  assert.equal(result.subscribers,null);
  assert.equal(result.analyticsAuthorized,false);
  await assert.rejects(channelPerformance({...connection,channelId:'other'},create),/not verified/);
});

test('source lookup uses only a fixed official public endpoint and returns references, not verification', async () => {
  const { findFactSources } = await import('../src/services/fact-sources.js');
  const items = await findFactSources('https://private.example', async (url, opts) => {
    assert.equal(url.origin, 'https://en.wikipedia.org');
    assert.equal(url.searchParams.get('srsearch'), 'https://private.example');
    assert.equal(opts.redirect,'error');
    return { ok:true, json:async()=>({query:{search:[{title:'Reference',pageid:123},{title:'Invalid',pageid:'http://private'}]}}) };
  });
  assert.deepEqual(items,[{title:'Reference',url:'https://en.wikipedia.org/?curid=123',provider:'Wikipedia'}]);
  await assert.rejects(findFactSources(''),/Enter a topic/);
});

test('authorized analytics requests only the verified channel and displays raw returned report', async () => {
  const connection = { channelId:'mine', scopes:'https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly' };
  const result = await channelPerformance(connection,async()=>({
    youtube:{channels:{list:async()=>({data:{items:[{id:'mine'}]}})}},
    analytics:{reports:{query:async(body)=>{
      assert.equal(body.ids,'channel==MINE');
      assert.equal(body.dimensions,'day');
      return {data:{columnHeaders:[{name:'day'},{name:'views'}],rows:[['2026-12-28',7]]}};
    }}}
  }));
  assert.equal(result.analyticsAuthorized,true);
  assert.deepEqual(result.report.rows,[['2026-12-28',7]]);
});
