import test from 'node:test';
import assert from 'node:assert/strict';
import { getChannelUploadCount } from '../src/integrations/youtube/channel-uploads.js';

function fakeYoutube(count, channelId = 'channel1') {
  return async () => ({
    channels: { async list(params) {
      assert.equal(params.mine, true);
      return { data: { items: [
        { id: channelId, contentDetails: { relatedPlaylists: { uploads: 'uploads1' } } }
      ] } };
    } },
    playlistItems: { async list(params) {
      assert.equal(params.playlistId, 'uploads1');
      assert.equal(params.maxResults, 1);
      assert.equal(params.fields, 'pageInfo(totalResults)');
      return { data: { pageInfo: { totalResults: count } } };
    } }
  });
}

test('authenticated uploads playlist counts existing YouTube videos independently of local jobs', async () => {
  const result = await getChannelUploadCount({ channelId: 'channel1' }, fakeYoutube(1));
  assert.equal(result.channelId, 'channel1');
  assert.equal(result.count, 1);
  assert.ok(result.checkedAt);
  assert.equal((await getChannelUploadCount({ channelId: 'channel1' }, fakeYoutube(0))).count, 0);
});

test('mismatched connected channel cannot be read', async () => {
  await assert.rejects(getChannelUploadCount({ channelId: 'channel1' }, fakeYoutube(1, 'other')), /could not be verified/);
});

test('missing or invalid YouTube count is an error, not a fabricated zero', async () => {
  for (const bad of [undefined, null, -1, '1']) {
    await assert.rejects(getChannelUploadCount({ channelId: 'channel1' }, fakeYoutube(bad)), /did not return an upload count/);
  }
});

test('upload count endpoint requires an application session before contacting YouTube', async () => {
  const { default: express } = await import('express');
  const { default: router } = await import('../src/routes/youtube.routes.js');
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'local-test-secret-at-least-32-characters';
  const app = express();
  app.use('/api/youtube', router);
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise(resolve => server.once('listening', resolve));
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/youtube/upload-count');
    assert.equal(response.status, 401);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  }
});
