import test from 'node:test';
import assert from 'node:assert/strict';

test('Studio uploads small media directly to the signed R2 URL', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  const projectId = 'project-1';
  const assetId = 'asset-1';

  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url, options });

    if (url === '/api/studio' && !options.method) {
      return { ok: true, json: async () => ({ csrfToken: 'csrf-test', projects: [] }) };
    }

    if (url === '/api/studio/' + projectId + '/media/' + assetId + '/upload') {
      return { ok: true, json: async () => ({ url: 'https://r2.example.test/signed-upload' }) };
    }

    if (url === 'https://r2.example.test/signed-upload') {
      return { ok: true, json: async () => ({}) };
    }

    if (url === '/api/studio/' + projectId + '/media/' + assetId + '/complete') {
      return { ok: true, json: async () => ({ ok: true }) };
    }

    throw new Error('Unexpected fetch URL: ' + url);
  };

  try {
    const { uploadAsset } = await import('../src/api/studio.js?test=small-upload');
    const file = { size: 1024 * 1024, type: 'video/mp4' };
    const result = await uploadAsset(projectId, { id: assetId, file });

    assert.deepEqual(result, { ok: true });
    assert.equal(calls.length, 4);
    assert.equal(calls[1].options.method, 'POST');
    assert.equal(calls[2].url, 'https://r2.example.test/signed-upload');
    assert.equal(calls[2].options.method, 'PUT');
    assert.equal(calls[2].options.headers['If-None-Match'], '*');
    assert.equal(calls[3].options.method, 'POST');
    assert.ok(!calls.some(call => call.url === '/api/studio/' + projectId + '/media/' + assetId));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
