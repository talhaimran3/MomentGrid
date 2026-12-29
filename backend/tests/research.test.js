import test from 'node:test';
import assert from 'node:assert/strict';
import { searchVideos, processResearchRun } from '../src/services/research.js';

test('search uses one authorized API search and one statistics batch, preserves order and unknown counts', async () => {
  const ids = ['abcdefghijk', 'lmnopqrstuv'];
  const calls = [];
  const api = {
    search: { async list(body, options) {
      calls.push(body);
      assert.equal(body.q, '#gaming');
      assert.deepEqual(body.type, ['video']);
      assert.equal(body.order, 'viewCount');
      assert.equal(body.regionCode, 'GB');
      assert.ok(body.publishedAfter);
      assert.equal(options.retry, false);
      return { data: { items: ids.map(videoId => ({ id: { videoId } })) } };
    }},
    videos: { async list(body) {
      calls.push(body);
      assert.deepEqual(body.id, ids);
      return { data: { items: [...ids].reverse().map(id => ({
        id, snippet: { title: id, channelTitle: 'Creator', publishedAt: '2026-12-28T00:00:00Z' },
        statistics: { viewCount: '1234567', likeCount: '0' }, contentDetails: { duration: 'PT2M' }
      })) } };
    }}
  };
  const result = await searchVideos({ query: '#gaming', region: 'GB', days: 7 }, {}, async () => api);
  assert.equal(calls.length, 2);
  assert.deepEqual(result.videos.map(v => v.id), ids);
  assert.equal(result.videos[0].views, '1234567');
  assert.equal(result.videos[0].likes, '0');
  assert.equal(result.videos[0].comments, null);
  await assert.rejects(searchVideos({ query: ' ', days: 7 }, {}, async () => assert.fail('No call')), /valid search/);
});

test('research worker uses user notes only, keeps ideas separate and claims once', async () => {
  const row = { status: 'queued' };
  const db = { researchRun: { async updateMany({ where, data }) {
    if (row.status !== where.status) return { count: 0 };
    Object.assign(row, data); return { count: 1 };
  } } };
  const job = { data: { id: 'run', topic: 'gaming', notes: 'original commentary', chain: [{ provider: 'gemini', model: 'model' }] } };
  let calls = 0;
  const run = async options => {
    calls++;
    assert.match(options.prompt, /original commentary/);
    assert.match(options.prompt, /do not invent statistics/);
    assert.equal(options.runId, 'run');
    return { output: 'Create an original tutorial.' };
  };
  await processResearchRun(job, db, run);
  assert.equal(row.status, 'completed');
  assert.equal(row.result, 'Create an original tutorial.');
  await processResearchRun(job, db, run);
  assert.equal(calls, 1);
});

test('channel search uses explicit page token and hides unavailable subscribers', async () => {
  const id = 'UC' + 'a'.repeat(22);
  const api = {
    search: { async list(body) {
      assert.deepEqual(body.type, ['channel']);
      assert.equal(body.pageToken, 'NEXT');
      assert.equal(body.publishedAfter, undefined);
      return { data: { items: [{ id: { channelId: id } }], nextPageToken: 'MORE' } };
    }},
    channels: { async list(body) {
      assert.deepEqual(body.id, [id]);
      return { data: { items: [{ id, snippet: { title: 'Test' }, statistics: { hiddenSubscriberCount: true, subscriberCount: '5', videoCount: '2' } }] } };
    }}
  };
  const result = await searchVideos({ query: 'test', type: 'channel', pageToken: 'NEXT' }, {}, async () => api);
  assert.equal(result.channels[0].subscribers, null);
  assert.equal(result.channels[0].videos, '2');
  assert.equal(result.nextPageToken, 'MORE');
  await assert.rejects(searchVideos({ query: 'test', type: 'playlist' }), /Invalid search/);
});
