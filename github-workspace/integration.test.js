import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { generateKeyPairSync, verify } from 'node:crypto';
import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { githubApp, appJwt, WorkspaceError } from './app-auth.js';
import { GitWorkspace, validatePath, branchName } from './git-workspace.js';
import { WorkspaceState } from './state.js';
import { manualUsage, usageSummary } from './usage.js';
import { createWorkspaceHandler } from './routes.js';

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' }
});

test('app JWT uses a short-lived RS256 signature', () => {
  const parts = appJwt(42, privateKey, 1000).split('.');
  assert.deepEqual(JSON.parse(Buffer.from(parts[1], 'base64url')), { iat: 940, exp: 1540, iss: '42' });
  assert.ok(verify('RSA-SHA256', Buffer.from(parts.slice(0, 2).join('.')), publicKey, Buffer.from(parts[2], 'base64url')));
});

test('GitHub App requests a repository-scoped token and paginates installations', async () => {
  const env = { GITHUB_APP_ID: '42', GITHUB_APP_SLUG: 'test-app', GITHUB_APP_PRIVATE_KEY_BASE64: Buffer.from(privateKey).toString('base64') };
  const calls = [];
  const app = githubApp(env, async (url, options) => {
    calls.push({ url, options });
    const data = url.includes('/access_tokens') ? { token: 'test-only' }
      : url.endsWith('page=1') ? Array.from({ length: 100 }, (_, i) => ({ id: i + 1, account: { login: 'owner' }, permissions: { contents: 'write' } }))
      : [{ id: 101, account: { login: 'owner2' } }];
    return { ok: true, json: async () => data };
  });
  assert.equal((await app.installations()).length, 101);
  assert.equal(await app.token(7, 8, true), 'test-only');
  assert.deepEqual(JSON.parse(calls.at(-1).options.body), { permissions: { metadata: 'read', contents: 'write' }, repository_ids: [8] });
  assert.equal(calls.at(-1).options.redirect, 'error');
  const revoked = githubApp(env, async () => ({ ok: false, status: 404 }));
  await assert.rejects(revoked.token(7, 8), error => error.status === 404);
});

function rawGit(cwd, ...args) {
  return execFileSync('git', args, {
    cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
      GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.invalid',
      GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.invalid' }
  }).trim();
}

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), 'mg-workspace-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const remote = join(directory, 'remote.git');
  const root = join(directory, 'working');
  rawGit(directory, 'init', '--bare', '--initial-branch=main', remote);
  rawGit(directory, 'clone', remote, root);
  await writeFile(join(root, 'file.txt'), 'initial\n');
  await writeFile(join(root, '.gitignore'), 'ignored.txt\n');
  rawGit(root, 'add', '.');
  rawGit(root, 'commit', '-m', 'Initial');
  rawGit(root, 'push', '-u', 'origin', 'main');
  const workspace = new GitWorkspace(root);
  // Only tests enable the file protocol; all normal calls disable it.
  const git = workspace.git.bind(workspace);
  workspace.git = (args, options) => git(args, { ...options, localTest: true });
  return { directory, remote, root, workspace };
}

async function edit(workspace, value) {
  const file = await workspace.file('file.txt');
  await workspace.save(file.path, value, false, file.revision);
  assert.ok((await workspace.run('stage', { path: file.path })).ok);
  assert.ok((await workspace.run('commit', { message: value.trim() })).ok);
}

test('real Git checkout, file editing, stale saves, diff, stage, commit, push and pull', async t => {
  const { workspace, root, directory, remote } = await fixture(t);
  assert.throws(() => validatePath('../outside'));
  assert.throws(() => validatePath('.git/config'));
  assert.throws(() => branchName('--force'));
  await symlink('/etc/passwd', join(root, 'outside'));
  await assert.rejects(workspace.file('outside'), /Symbolic/);
  await rm(join(root, 'outside'));
  await assert.rejects(workspace.save('ignored.txt', 'secret', true), /Ignored/);
  const file = await workspace.file('file.txt');
  await workspace.save(file.path, 'changed\n', false, file.revision);
  await assert.rejects(workspace.save(file.path, 'overwrite', false, file.revision), /changed since/);
  assert.match((await workspace.diff(file.path)).text, /changed/);
  assert.match((await workspace.search('changed')).text, /file.txt:1:changed/);
  await assert.rejects(workspace.run('createBranch', { branch: 'feature' }), /Commit or resolve/);
  assert.ok((await workspace.run('stage', { path: file.path })).ok);
  assert.match((await workspace.diff(file.path, true)).text, /changed/);
  assert.ok((await workspace.run('unstage', { path: file.path })).ok);
  assert.ok((await workspace.run('stage', { path: file.path })).ok);
  assert.ok((await workspace.run('commit', { message: 'Edit file' })).ok);
  assert.ok((await workspace.run('push', {})).ok);
  const other = join(directory, 'other');
  rawGit(directory, 'clone', remote, other);
  assert.equal(rawGit(other, 'show', 'HEAD:file.txt'), 'changed');
  await writeFile(join(other, 'file.txt'), 'remote change\n');
  rawGit(other, 'commit', '-am', 'Remote change');
  rawGit(other, 'push');
  assert.ok((await workspace.run('pull', {})).ok);
  assert.equal((await workspace.file('file.txt')).content, 'remote change\n');
  await workspace.save('new/a.txt', 'new', true);
  await workspace.rename('new/a.txt', 'new/b.txt');
  assert.ok((await workspace.files()).paths.includes('new/b.txt'));
  await workspace.delete('new/b.txt');
  assert.ok((await workspace.status()).changes.length === 0);
  assert.ok((await workspace.history()).some(item => item.subject === 'Remote change'));
  const commits = await workspace.history('file.txt', 'main');
  assert.equal((await workspace.version('file.txt', commits[0].sha)).content, 'remote change\n');
});

test('real merge and rebase conflict resolution, safe branch operations and abort', async t => {
  const { workspace } = await fixture(t);
  assert.ok((await workspace.run('createBranch', { branch: 'feature' })).ok);
  await edit(workspace, 'feature\n');
  assert.ok((await workspace.run('switchBranch', { branch: 'main' })).ok);
  await edit(workspace, 'main\n');
  const comparison = await workspace.run('compare', { branch: 'feature' });
  assert.equal(comparison.ahead, 1);
  assert.equal(comparison.behind, 1);
  assert.equal((await workspace.run('merge', { branch: 'feature' })).ok, false);
  assert.equal((await workspace.status()).operation, 'merge');
  const conflict = await workspace.conflict('file.txt');
  assert.equal(conflict.stage2, 'main\n');
  assert.equal(conflict.stage3, 'feature\n');
  await assert.rejects(workspace.run('continue', {}), /stage every conflict/);
  assert.ok((await workspace.run('abort', {})).ok);
  assert.ok((await workspace.run('switchBranch', { branch: 'feature' })).ok);
  assert.equal((await workspace.run('rebase', { branch: 'main' })).ok, false);
  const rebase = await workspace.conflict('file.txt');
  await workspace.save('file.txt', 'resolved\n', false, rebase.working.revision);
  assert.ok((await workspace.run('stage', { path: 'file.txt' })).ok);
  assert.ok((await workspace.run('continue', {})).ok);
  assert.equal((await workspace.status()).operation, null);
  assert.ok((await workspace.run('renameBranch', { branch: 'feature', newBranch: 'resolved' })).ok);
  assert.ok((await workspace.run('switchBranch', { branch: 'main' })).ok);
  assert.ok((await workspace.run('merge', { branch: 'resolved' })).ok);
  assert.ok((await workspace.run('deleteBranch', { branch: 'resolved' })).ok);
});

test('cross-repository comparison and synchronization, non-fast-forward push refused', async t => {
  const { workspace, root, directory, remote } = await fixture(t);
  const source = join(directory, 'source');
  rawGit(directory, 'clone', remote, source);
  await writeFile(join(source, 'source.txt'), 'source\n');
  rawGit(source, 'add', 'source.txt');
  rawGit(source, 'commit', '-m', 'Source change');
  const adapter = workspace.git.bind(workspace);
  workspace.git = (args, options) => adapter(args.map(arg => arg === 'https://github.com/owner/source.git' ? source : arg), options);
  const options = { source: { fullName: 'owner/source', token: 'test' } };
  const comparison = await workspace.run('syncCompare', { sourceBranch: 'main' }, options);
  assert.equal(comparison.behind, 1);
  assert.match(comparison.files, /source.txt/);
  assert.ok((await workspace.run('syncMerge', { sourceBranch: 'main' }, options)).ok);
  assert.equal((await workspace.file('source.txt')).content, 'source\n');
  await writeFile(join(source, 'file.txt'), 'remote change\n');
  rawGit(source, 'commit', '-am', 'Remote change');
  rawGit(source, 'push');
  await writeFile(join(root, 'file.txt'), 'local change\n');
  rawGit(root, 'commit', '-am', 'Local change');
  assert.equal((await workspace.run('push', {})).ok, false);
  assert.equal((await workspace.run('pull', {})).ok, false);
});

test('manual usage estimates preserve unknown values', () => {
  const summary = usageSummary(manualUsage({ plan: 'free', coreHours: 108, machineCores: 2 }));
  assert.equal(summary.remaining.coreHours, 12);
  assert.equal(summary.machineHours, 6);
  assert.equal(summary.remaining.codespaceStorage, null);
  assert.deepEqual(summary.warnings, ['coreHours']);
  assert.throws(() => manualUsage({ coreHours: -1 }));
});

test('workspace handler checks owner, origin, approved installation, selection, confirmations and revocation', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'mg-state-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const store = new WorkspaceState(dir);
  const env = { GITHUB_WORKSPACE_EMAIL: 'owner@example.invalid', GITHUB_WORKSPACE_ACCOUNTS: 'owner', FRONTEND_ORIGIN: 'https://example.invalid/' };
  let revoked = false;
  const app = {
    configured: true, installUrl: 'https://github.com/apps/test',
    installations: async () => [{ id: 1, login: 'owner', contents: 'read' }, { id: 2, login: 'other', contents: 'write' }],
    repos: async () => [{ id: 9, installationId: 1, fullName: 'owner/repo' }],
    token: async () => { if (revoked) throw new WorkspaceError('Revoked.', 404); return 'not-for-browser'; },
    repository: async () => ({ id: 9, full_name: 'owner/repo', default_branch: 'main' })
  };
  const handler = createWorkspaceHandler(env, app, store);
  async function send(body, email = env.GITHUB_WORKSPACE_EMAIL, origin = 'https://example.invalid') {
    const response = { code: 200, set() {}, status(code) { this.code = code; return this; }, json(value) { this.body = value; } };
    await handler({ body, user: { email }, get: () => origin, is: () => true }, response);
    return response;
  }
  assert.equal((await send({ action: 'overview' }, 'other@example.invalid')).code, 403);
  assert.equal((await send({ action: 'overview' }, undefined, 'https://evil.invalid')).code, 403);
  assert.equal((await send({ action: 'overview' })).body.accounts.length, 1);
  assert.equal((await send({ action: 'discover', installationId: 2 })).code, 403);
  assert.equal((await send({ action: 'workspace', repoId: 9 })).code, 403);
  assert.equal((await send({ action: 'select', installationId: 1, repoId: 10 })).code, 403);
  assert.equal((await send({ action: 'select', installationId: 1, repoId: 9 })).code, 200);
  assert.equal((await send({ action: 'workspace', repoId: 9 })).body.readOnly, true);
  assert.equal((await send({ action: 'save', repoId: 9 })).code, 403);
  assert.equal((await send({ action: 'remove', repoId: 9 })).code, 400);
  assert.equal((await send({ action: 'disconnect', installationId: 1, confirmed: true })).code, 200);
  assert.equal((await send({ action: 'workspace', repoId: 9 })).code, 403);
  assert.equal((await send({ action: 'reconnect', installationId: 1, confirmed: true })).code, 200);
  revoked = true;
  assert.equal((await send({ action: 'workspace', repoId: 9 })).code, 404);
  assert.equal((await send({ action: 'remove', repoId: 9, confirmed: true })).code, 200);
  assert.deepEqual((await store.load()).repos, {});
});
