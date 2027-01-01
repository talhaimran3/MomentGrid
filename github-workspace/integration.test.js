import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { githubApp, WorkspaceError } from './app-auth.js';
import { GitWorkspace, validatePath, branchName } from './git-workspace.js';
import { WorkspaceState } from './state.js';
import { manualUsage, usageSummary, codespacesStorageUsage, codespacesComputeUsage, codespacesDailyTrend } from './usage.js';
import { createWorkspaceHandler } from './routes.js';

const authEnv = {
  GITHUB_APP_CLIENT_ID: 'test-client', GITHUB_APP_CLIENT_SECRET: 'test-secret',
  GITHUB_APP_SLUG: 'test-app', FRONTEND_ORIGIN: 'https://example.invalid/'
};

test('GitHub OAuth authorization uses PKCE, account picker and expiring user credentials', async () => {
  const calls = [];
  const app = githubApp(authEnv, async (url, options) => {
    calls.push({ url, options });
    return { ok: true, json: async () => ({ access_token: 'test-access', refresh_token: 'test-refresh', expires_in: 28800 }) };
  });
  const authorize = new URL(app.authorizeUrl('state-test', 'verifier-test'));
  assert.equal(authorize.origin, 'https://github.com');
  assert.equal(authorize.searchParams.get('client_id'), 'test-client');
  assert.equal(authorize.searchParams.get('state'), 'state-test');
  assert.equal(authorize.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(authorize.searchParams.get('code_challenge'), createHash('sha256').update('verifier-test').digest('base64url'));
  assert.equal(authorize.searchParams.get('prompt'), 'select_account');
  assert.equal(authorize.searchParams.get('scope'), 'offline_access');
  assert.equal(authorize.searchParams.get('redirect_uri'), 'https://example.invalid/api/github/auth/callback');
  assert.equal(authorize.searchParams.has('client_secret'), false);
  const token = await app.exchangeCode('auth-code', 'verifier-test');
  assert.equal(token.accessToken, 'test-access');
  const body = new URLSearchParams(calls[0].options.body);
  assert.equal(body.get('code_verifier'), 'verifier-test');
  assert.equal(body.get('client_secret'), 'test-secret');
  assert.equal(calls[0].options.redirect, 'error');
  await app.refresh('test-refresh');
  const refresh = new URLSearchParams(calls[1].options.body);
  assert.equal(refresh.get('grant_type'), 'refresh_token');
  assert.equal(refresh.get('refresh_token'), 'test-refresh');
  const nonExpiring = githubApp(authEnv, async () => ({ ok: true, json: async () => ({ access_token: 'test-only' }) }));
  await assert.rejects(nonExpiring.exchangeCode('auth-code', 'verifier-test'), error => error.status === 401);
});

test('GitHub discovery uses user access token, user installations and repo permissions', async () => {
  const calls = [];
  const app = githubApp(authEnv, async (url, options) => {
    calls.push({ url, options });
    if (url.includes('/repositories?')) return { ok: true, json: async () => ({
      repositories: [{ id: 9, full_name: 'owner/private', permissions: { pull: true, push: false } }]
    }) };
    if (url.includes('/user/installations?')) return { ok: true, json: async () => ({
      installations: url.endsWith('page=1') ? Array.from({ length: 100 }, (_, i) => ({ id: i + 1, account: { login: 'owner' }, permissions: { contents: 'write' } })) : [{ id: 101, account: { login: 'other' } }]
    }) };
    if (options.method === 'DELETE') return { ok: true, status: 204 };
    return { ok: true, json: async () => ({ id: 7, login: 'owner', email: 'private@example.invalid' }) };
  });
  assert.deepEqual(await app.user('test-token'), { id: 7, login: 'owner', avatar: null });
  assert.equal((await app.installations('test-token')).length, 101);
  const repos = await app.repos(1, 'test-token');
  assert.equal(repos[0].canRead, true);
  assert.equal(repos[0].canWrite, false);
  assert.ok(calls.slice(0, 4).every(call => call.options.headers.Authorization === 'Bearer test-token'));
  assert.ok(calls.every(call => !call.url.includes('/access_tokens')));
  assert.equal(await app.revoke('test-token'), true);
  assert.equal(calls.at(-1).options.method, 'DELETE');
  const revoked = githubApp(authEnv, async () => ({ ok: false, status: 401 }));
  await assert.rejects(revoked.user('test-token'), error => error.status === 401);
});


test('billing usage summary uses the signed-in personal account and current UTC month', async () => {
  const calls = [];
  const app = githubApp(authEnv, async (url, options) => {
    calls.push({ url, options });
    return { ok: true, json: async () => ({ usageItems: [] }) };
  });
  const report = await app.billingUsageSummary('owner', 'test-token');
  assert.deepEqual(report.usageItems, []);
  assert.equal(calls.length, 1);
  const requestUrl = new URL(calls[0].url);
  assert.equal(requestUrl.pathname, '/users/owner/settings/billing/usage/summary');
  assert.equal(requestUrl.searchParams.get('product'), 'codespaces');
  assert.equal(requestUrl.searchParams.get('year'), String(new Date().getUTCFullYear()));
  assert.equal(requestUrl.searchParams.get('month'), String(new Date().getUTCMonth() + 1));
  assert.equal(calls[0].options.headers.Authorization, 'Bearer test-token');
  assert.equal(calls[0].options.headers['X-GitHub-Api-Version'], '2026-03-10');

  const denied = githubApp(authEnv, async () => ({ ok: false, status: 403 }));
  await assert.rejects(denied.billingUsageSummary('owner', 'test-token'), error => error.status === 403);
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


test('Codespaces storage usage sums storage SKUs, excludes compute, and preserves missing data', () => {
  const summary = codespacesStorageUsage({
    timePeriod: { year: 2027, month: 1 },
    usageItems: [
      { product: 'Codespaces', sku: 'codespaces_storage', unitType: 'GB-month', grossQuantity: 4.25, netAmount: 0 },
      { product: 'Codespaces', sku: 'codespaces_prebuild_storage', unitType: 'GB-months', grossQuantity: 1.75, netAmount: 0 },
      { product: 'Codespaces', sku: 'codespaces_compute_d2', unitType: 'hours', grossQuantity: 12, netAmount: 0 },
      { product: 'Actions', sku: 'actions_storage', unitType: 'GB', grossQuantity: 20, netAmount: 0 }
    ]
  }, 15);
  assert.equal(summary.status, 'available');
  assert.equal(summary.usedGbMonth, 6);
  assert.equal(summary.remainingGbMonth, 9);
  assert.equal(summary.percentUsed, 40);
  assert.equal(summary.breakdown.length, 2);

  const empty = codespacesStorageUsage({ usageItems: [] }, 15);
  assert.equal(empty.status, 'no_data');
  assert.equal(empty.usedGbMonth, null);
  assert.equal(empty.remainingGbMonth, null);
});

test('workspace handler isolates GitHub identities, checks user permissions and reauthorizes each selected repository', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'mg-state-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const env = { GITHUB_WORKSPACE_DIR: dir, FRONTEND_ORIGIN: 'https://example.invalid/' };
  let revoked = false;
  const app = {
    configured: true, installUrl: 'https://github.com/apps/test',
    installations: async token => token === 'first-token' ? [{ id: 1, login: 'owner', contents: 'write' }] : [{ id: 2, login: 'other', contents: 'write' }],
    repos: async (installationId, token) => {
      if (revoked) return [];
      return installationId === 1 && token === 'first-token'
        ? [{ id: 9, installationId: 1, fullName: 'owner/repo', canRead: true, canWrite: false }]
        : [{ id: 10, installationId: 2, fullName: 'other/repo', canRead: true, canWrite: true }];
    },
    rateLimit: async () => ({ resources: { core: { limit: 5000, remaining: 4999, used: 1, reset: 0 } } }),
    billingUsageSummary: async username => {
      assert.equal(username, 'first');
      return {
        timePeriod: { year: new Date().getUTCFullYear(), month: new Date().getUTCMonth() + 1 },
        usageItems: [{ product: 'Codespaces', sku: 'codespaces_storage', unitType: 'gigabyte-months', grossQuantity: 4 }]
      };
    }
  };
  const handler = createWorkspaceHandler(env, app);
  const first = { identity: { id: 11, login: 'first' }, accessToken: 'first-token' };
  const second = { identity: { id: 22, login: 'second' }, accessToken: 'second-token' };
  async function send(body, session = first, origin = 'https://example.invalid') {
    const response = { code: 200, set() {}, status(code) { this.code = code; return this; }, json(value) { this.body = value; } };
    await handler({ body: { identityId: session?.identity.id, ...body }, github: session, githubPostVerified: origin === 'https://example.invalid', is: () => true }, response);
    return response;
  }
  assert.equal((await send({ action: 'overview' }, null)).code, 401);
  assert.equal((await send({ action: 'overview' }, first, 'https://evil.invalid')).code, 403);
  assert.equal((await send({ action: 'overview', identityId: 11 }, second)).body.code, 'GITHUB_IDENTITY_CHANGED');
  assert.equal((await send({ action: 'overview' })).body.accounts.length, 1);
  assert.equal((await send({ action: 'discover', installationId: 2 })).code, 403);
  assert.equal((await send({ action: 'workspace', repoId: 9 })).code, 403);
  assert.equal((await send({ action: 'select', installationId: 1, repoId: 10 })).code, 403);
  assert.equal((await send({ action: 'select', installationId: 1, repoId: 9 })).code, 200);
  const usageResponse = await send({ action: 'usage', installationId: 1 });
  assert.equal(usageResponse.code, 200);
  assert.equal(usageResponse.body.billingAccount, 'first');
  assert.equal(usageResponse.body.codespacesStorage.usedGbMonth, 4);
  assert.equal(usageResponse.body.codespacesStorage.remainingGbMonth, 11);
  assert.equal((await send({ action: 'usage' })).body.billingAccount, 'first');
  assert.equal((await send({ action: 'usage', installationId: 2 })).code, 403);
  assert.equal((await send({ action: 'overview' }, second)).body.selected.length, 0);
  assert.equal((await send({ action: 'workspace', repoId: 9 }, second)).code, 403);
  // The App has write permission, but this GitHub user only has read access.
  assert.equal((await send({ action: 'workspace', repoId: 9 })).body.readOnly, true);
  assert.equal((await send({ action: 'save', repoId: 9 })).code, 403);
  assert.equal((await send({ action: 'push', repoId: 9, confirmed: true })).code, 403);
  assert.equal((await send({ action: 'remove', repoId: 9 })).code, 400);
  assert.equal((await send({ action: 'disconnect', installationId: 1, confirmed: true })).code, 200);
  assert.equal((await send({ action: 'workspace', repoId: 9 })).code, 403);
  assert.equal((await send({ action: 'reconnect', installationId: 1, confirmed: true })).code, 200);
  revoked = true;
  assert.equal((await send({ action: 'workspace', repoId: 9 })).code, 403);
  assert.equal((await send({ action: 'overview' })).body.selected.length, 0);
  assert.equal((await send({ action: 'remove', repoId: 9, confirmed: true })).code, 200);
  assert.deepEqual((await new WorkspaceState(join(dir, 'users', '11')).load()).repos, {});
  assert.deepEqual((await new WorkspaceState(join(dir, 'users', '22')).load()).repos, {});
});

test('dated billing report requests the personal user and explicit month', async () => {
  const calls = [];
  const app = githubApp(authEnv, async (url, options) => {
    calls.push({ url, options });
    return { ok: true, json: async () => ({ usageItems: [] }) };
  });
  await app.billingUsageReport('owner', 'test-token', { year: 2026, month: 12 });
  const url = new URL(calls[0].url);
  assert.equal(url.pathname, '/users/owner/settings/billing/usage');
  assert.equal(url.searchParams.get('year'), '2026');
  assert.equal(url.searchParams.get('month'), '12');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer test-token');
  await assert.rejects(async () => app.billingUsageReport('../owner', 'test-token', { year: 2026, month: 12 }));
});

test('compute converts reported machine hours to core-hours, not storage', () => {
  const report = { usageItems: [
    { product: 'Codespaces', sku: 'codespaces_compute_d2', unitType: 'hours', grossQuantity: 10 },
    { product: 'Codespaces', sku: 'codespaces_compute_d8', unitType: 'hour', grossQuantity: 4 },
    { product: 'Codespaces', sku: 'codespaces_storage', unitType: 'GB-month', grossQuantity: 6 }
  ] };
  assert.equal(codespacesComputeUsage(report).usedCoreHours, 52);
  assert.equal(codespacesComputeUsage(report).remainingCoreHours, 68);
  report.usageItems[0].unitType = 'minutes';
  assert.equal(codespacesComputeUsage(report).status, 'unsupported_unit');
  assert.equal(codespacesComputeUsage({ usageItems: [] }).status, 'no_data');
});

test('daily trends use only reported dates and project from three complete recent days', () => {
  const today = new Date('2027-01-05T12:00:00Z');
  const row = (date, quantity, sku = 'Codespaces storage') => ({ date, quantity, sku, unitType: 'GB-month', product: 'Codespaces' });
  const report = { usageItems: [row('2027-01-02', 0.5), row('2027-01-03', 0.25), row('2027-01-03', 0.25, 'Codespaces prebuild storage'), row('2027-01-04', 0.5), row('2027-01-05', 0.1)] };
  const monthly = { status: 'available', usedGbMonth: 1.6 };
  const trend = codespacesDailyTrend(report, monthly, today);
  assert.equal(trend.days[0].usedGbMonth, null);
  assert.equal(trend.days[2].usedGbMonth, 0.5);
  assert.equal(trend.days[4].partial, true);
  assert.equal(trend.projection.dailyRate, 0.5);
  assert.equal(trend.projection.projectedGbMonth, 15.1);
  assert.equal(codespacesDailyTrend({ usageItems: report.usageItems.slice(1) }, monthly, today).projection, null);
  assert.equal(codespacesDailyTrend({ usageItems: [] }, monthly, today).projection, null);
  assert.equal(codespacesDailyTrend({ usageItems: [{ ...report.usageItems[0], unitType: 'GB' }] }, monthly, today).status, 'unsupported_unit');
  assert.equal(codespacesDailyTrend({ usageItems: [row('2026-12-31', 1)] }, monthly, today).status, 'incomplete');
});

test('storage fails closed for conflicting periods, unknown units and incomplete numbers', () => {
  const item = { product: 'Codespaces', sku: 'codespaces_storage', unitType: 'GB-month', grossQuantity: 16 };
  assert.equal(codespacesStorageUsage({ usageItems: [item] }).remainingGbMonth, 0);
  assert.ok(codespacesStorageUsage({ usageItems: [item] }).percentUsed > 100);
  assert.equal(codespacesStorageUsage({ usageItems: [{ ...item, grossQuantity: null }] }).status, 'incomplete');
  assert.equal(codespacesStorageUsage({ usageItems: [{ ...item, unitType: 'GB' }] }).status, 'unsupported_unit');
  assert.throws(() => codespacesStorageUsage({ usageItems: [item], timePeriod: { year: 2026, month: 12 } }, 15, { year: 2027, month: 1 }));
});

test('personal billing access denial preserves rate limits and does not depend on an installation', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'mg-billing-denial-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const app = {
    installations: async () => [],
    rateLimit: async () => ({ resources: { core: { remaining: 50, limit: 60 } } }),
    billingUsageSummary: async (username, token) => {
      assert.equal(username, 'owner');
      assert.equal(token, 'fixture');
      throw new WorkspaceError('Forbidden', 403);
    },
    billingUsageReport: async () => assert.fail('Do not request trends after denied summary')
  };
  const handler = createWorkspaceHandler({ GITHUB_WORKSPACE_DIR: dir }, app);
  const res = { code: 200, set() {}, status(code) { this.code = code; return this; }, json(value) { this.body = value; } };
  await handler({ body: { identityId: 1, action: 'usage' }, github: { identity: { id: 1, login: 'owner' }, accessToken: 'fixture' }, githubPostVerified: true, is: () => true }, res);
  assert.equal(res.code, 200);
  assert.equal(res.body.billingStatus, 'denied');
  assert.equal(res.body.codespacesStorage, null);
  assert.equal(res.body.rate.core.remaining, 50);
  assert.match(res.body.billingError, /Plan: Read-only/);
});

test('live GitHub gigabyte-months unit is accepted in monthly summaries and daily reports', () => {
  const row = { product: 'Codespaces', sku: 'codespaces_storage', unitType: 'gigabyte-months', grossQuantity: 4.5 };
  const prebuild = { ...row, sku: 'codespaces_prebuild_storage', grossQuantity: 1.5 };
  const monthly = codespacesStorageUsage({ usageItems: [row, prebuild] }, 15);
  assert.equal(monthly.status, 'available');
  assert.equal(monthly.usedGbMonth, 6);
  assert.equal(monthly.remainingGbMonth, 9);
  assert.equal(monthly.percentUsed, 40);
  assert.equal(monthly.breakdown.length, 2);
  const daily = codespacesDailyTrend({ usageItems: [
    { ...row, date: '2027-01-01', quantity: 0.2 },
    { ...prebuild, date: '2027-01-01', quantity: 0.3 }
  ] }, monthly, new Date('2027-01-01T06:46:41Z'));
  assert.equal(daily.status, 'available');
  assert.equal(daily.days[0].usedGbMonth, 0.5);
  assert.equal(daily.days[0].partial, true);
  assert.equal(daily.projection, null);
  assert.deepEqual(codespacesStorageUsage({ usageItems: [{ ...row, unitType: 'gigabyte-hours' }] }).unsupportedUnits, ['gigabyte-hours']);
  assert.equal(codespacesDailyTrend({ usageItems: [{ ...row, unitType: 'gigabyte-hours', date: '2027-01-01', quantity: 1 }] }, monthly, new Date('2027-01-01T06:46:41Z')).status, 'unsupported_unit');
  assert.deepEqual(codespacesComputeUsage({ usageItems: [] }), { status: 'no_data', allowanceCoreHours: 120 });
});
