import test from 'node:test';
import assert from 'node:assert/strict';
import { createGitHubApi } from './github-api.js';
import { createSelection } from './selection.js';

test('requires a server-side token', () => {
  assert.throws(() => createGitHubApi(''));
});

test('discovery uses GitHub API and handles failure', async () => {
  const api = createGitHubApi('test-token', async (url, options) => {
    assert.ok(url.startsWith('https://api.github.com/user/repos?'));
    assert.equal(options.headers.Authorization, 'Bearer test-token');
    return { ok: true, json: async () => [{ id: 1 }] };
  });
  assert.deepEqual(await api.listRepositories(), [{ id: 1 }]);
  const denied = createGitHubApi('test-token', async () => ({ ok: false, status: 403 }));
  await assert.rejects(denied.getAccount(), /403/);
});

test('selection requires an accessible repository and can be removed', () => {
  const selection = createSelection();
  assert.deepEqual(selection.list(), []);
  assert.throws(() => selection.select(2, [1]));
  selection.select(1, [1]);
  assert.deepEqual(selection.list(), [1]);
  selection.remove(1);
  assert.deepEqual(selection.list(), []);
});
