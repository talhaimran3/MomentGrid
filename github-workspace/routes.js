import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { githubApp, WorkspaceError, positiveId } from './app-auth.js';
import { GitWorkspace, githubUrl } from './git-workspace.js';
import { WorkspaceState } from './state.js';
import { plans, manualUsage, usageSummary, codespacesStorageUsage, codespacesComputeUsage, codespacesDailyTrend } from './usage.js';

const defaultRoot = fileURLToPath(new URL('../backend/storage/github-workspace/', import.meta.url));
const confirmations = new Set(['deleteFile', 'renameFile', 'pull', 'push', 'deleteBranch', 'renameBranch', 'merge', 'rebase', 'continue', 'abort', 'syncMerge', 'syncRebase', 'remove', 'disconnect']);

export function createWorkspaceHandler(env = process.env, app = githubApp(env)) {
  const busy = new Set();

  async function account(id, state, token, allowDisabled = false) {
    const item = (await app.installations(token)).find(item => item.id === positiveId(id));
    if (!item || item.suspended || (!allowDisabled && state.disabled.includes(item.id))) {
      throw new WorkspaceError('Installation is unavailable, suspended or disconnected.', 403);
    }
    return item;
  }

  async function selected(id, state, store, session) {
    const key = String(positiveId(id));
    const entry = state.repos[key];
    if (!entry) throw new WorkspaceError('Select this repository explicitly before opening it.', 403);
    const token = session.accessToken;
    const installation = await account(entry.installationId, state, token);
    const repo = (await app.repos(installation.id, token)).find(item => item.id === Number(key));
    if (!repo || !repo.canRead || !['read', 'write'].includes(installation.contents)) {
      throw new WorkspaceError('GitHub has not granted Contents access to this repository.', 403);
    }
    githubUrl(repo.fullName);
    return {
      token, fullName: repo.fullName, defaultBranch: repo.defaultBranch,
      readOnly: repo.archived || installation.contents !== 'write' || !repo.canWrite,
      git: new GitWorkspace(store.repoPath(installation.id, repo.id), {
        authorName: session.identity.login,
        authorEmail: session.identity.id + '+' + session.identity.login + '@users.noreply.github.com'
      })
    };
  }

  async function dispatch(data, state, store, session) {
    const action = data.action;
    const token = session.accessToken;
    if (confirmations.has(action) && data.confirmed !== true) throw new WorkspaceError('Confirmation is required.');
    if (action === 'overview') {
      const accounts = (await app.installations(token)).map(item => ({ ...item, disconnected: state.disabled.includes(item.id) }));
      // Do not return old private repository metadata after access is revoked.
      const selected = [];
      for (const item of accounts) {
        if (item.suspended || item.disconnected || !Object.values(state.repos).some(repo => repo.installationId === item.id)) continue;
        const available = await app.repos(item.id, token);
        selected.push(...available.filter(repo => repo.canRead && state.repos[String(repo.id)]?.installationId === item.id));
      }
      return { configured: true, installUrl: app.installUrl, accounts, selected, plans };
    }
    if (action === 'discover') {
      const installation = await account(data.installationId, state, token);
      const repos = await app.repos(installation.id, token);
      return { repos: repos.filter(repo => repo.canRead).map(repo => ({ ...repo, selected: state.repos[String(repo.id)]?.installationId === installation.id })) };
    }
    if (action === 'select') {
      const installation = await account(data.installationId, state, token);
      const id = positiveId(data.repoId);
      const repo = (await app.repos(installation.id, token)).find(item => item.id === id && item.canRead);
      if (!repo) throw new WorkspaceError('GitHub has not granted access to this repository.', 403);
      state.repos[String(id)] = repo;
      await store.save(state);
      return { ok: true, output: 'Repository selected.' };
    }
    if (action === 'remove') {
      delete state.repos[String(positiveId(data.repoId))];
      await store.save(state);
      return { ok: true, output: 'Workspace access removed. Working files and GitHub repository retained.' };
    }
    if (action === 'disconnect' || action === 'reconnect') {
      const item = await account(data.installationId, state, token, true);
      state.disabled = state.disabled.filter(id => id !== item.id);
      if (action === 'disconnect') state.disabled.push(item.id);
      await store.save(state);
      return { ok: true, output: action === 'disconnect' ? 'Installation disabled locally. Revoke access in GitHub to uninstall it.' : 'Installation enabled locally.' };
    }
    if (action === 'usage' || action === 'saveUsage') {
      const item = data.installationId ? await account(data.installationId, state, token) : null;
      const usageKey = item ? String(item.id) : 'personal';
      if (action === 'saveUsage') {
        try { state.usage[usageKey] = manualUsage(data.usage); }
        catch (error) { throw new WorkspaceError(error.message); }
        await store.save(state);
      }
      let rate = null;
      let rateError = null;
      try {
        const result = await app.rateLimit(token);
        rate = result.resources;
      } catch (error) {
        if (error.status === 401) throw error;
        rateError = error instanceof WorkspaceError ? error.message : 'Rate-limit information unavailable.';
      }
      let codespacesStorage = null;
      let billingError = null;
      let billingStatus = null;
      let codespacesCompute = null;
      let trend = null;
      let trendError = null;
      const manual = state.usage[usageKey];
      const personalPlan = manual?.plan === 'pro' ? plans.pro : plans.free;
      const allowance = manual?.codespacesAllowanceGbMonth ?? personalPlan.codespaceStorage;
      const now = new Date();
      const period = { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };

      try {
        if (typeof app.billingUsageSummary !== 'function') {
          throw new WorkspaceError('GitHub billing usage is not configured.', 503);
        }
        const report = await app.billingUsageSummary(session.identity.login, token, period);
        codespacesStorage = codespacesStorageUsage(report, allowance, period);
        codespacesCompute = codespacesComputeUsage(report, personalPlan.coreHours);
        billingStatus = codespacesStorage.status;
        if (typeof app.billingUsageReport === 'function' && codespacesStorage.status === 'available') {
          try {
            trend = codespacesDailyTrend(await app.billingUsageReport(session.identity.login, token, period), codespacesStorage, now);
          } catch (error) {
            if (error.status === 401) throw error;
            trendError = 'Dated usage report unavailable. Monthly totals are unaffected.';
          }
        }
      } catch (error) {
        if (error.status === 401) throw error;
        codespacesStorage = null;
        codespacesCompute = null;
        billingStatus = error.status === 403 ? 'denied' : error.status === 404 ? 'unavailable' : 'error';
        if (error.status === 403) {
          billingError = 'GitHub denied billing usage access or rate limited the request. Check API limits; if permission is missing, enable GitHub App Account permissions → Plan: Read-only, approve any permission update, then sign in to GitHub again.';
        } else if (error.status === 404) {
          billingError = 'GitHub did not expose a billing usage summary for this personal account. The billing endpoint may not be available for this account yet.';
        } else {
          billingError = error instanceof WorkspaceError ? error.message : 'Codespaces billing response could not be verified.';
        }
      }

      return {
        rate, rateError,
        billingUrl: 'https://github.com/settings/billing',
        billingAccount: session.identity.login,
        billingError, billingStatus,
        codespacesStorage, codespacesCompute, trend, trendError,
        ...usageSummary(state.usage[usageKey])
      };
    }
    const writeActions = new Set(['save', 'createFile', 'renameFile', 'deleteFile', 'stage', 'unstage', 'commit', 'push', 'createBranch', 'switchBranch', 'trackBranch', 'renameBranch', 'deleteBranch', 'merge', 'rebase', 'continue', 'abort', 'syncMerge', 'syncRebase', 'pull']);
    const needsWrite = writeActions.has(action);
    const repo = await selected(data.repoId, state, store, session);
    if (needsWrite && repo.readOnly) throw new WorkspaceError('Repository is read only.', 403);
    if (action === 'clone') {
      const result = await repo.git.clone(repo.fullName, repo.token);
      return { ok: result.ok, output: result.output };
    }
    if (!(await repo.git.opened())) return { opened: false, defaultBranch: repo.defaultBranch, readOnly: repo.readOnly };
    await repo.git.checkRemote(repo.fullName);
    switch (action) {
      case 'workspace':
        return { opened: true, readOnly: repo.readOnly, defaultBranch: repo.defaultBranch, status: await repo.git.status(), ...(await repo.git.files()), branches: await repo.git.branches() };
      case 'file': return repo.git.file(data.path);
      case 'save': return repo.git.save(data.path, data.content, false, data.expected);
      case 'createFile': return repo.git.save(data.path, data.content, true);
      case 'renameFile': return repo.git.rename(data.path, data.newPath);
      case 'deleteFile': return repo.git.delete(data.path);
      case 'history': return repo.git.history(data.path, data.branch);
      case 'search': return repo.git.search(data.query);
      case 'version': return repo.git.version(data.path, data.sha);
      case 'remoteBranches': {
        const branches = await app.branches(repo.fullName, repo.token);
        return branches.map(item => ({ name: item.name, protected: item.protected }));
      }
      case 'diff': return repo.git.diff(data.path, data.staged === true);
      case 'conflict': return repo.git.conflict(data.path);
      default: {
        let source;
        if (['syncCompare', 'syncMerge', 'syncRebase'].includes(action)) {
          if (positiveId(data.sourceId) === positiveId(data.repoId)) throw new WorkspaceError('Choose a different source repository.');
          source = await selected(data.sourceId, state, store, session);
        }
        if (['deleteBranch', 'renameBranch'].includes(action) && data.branch === repo.defaultBranch) throw new WorkspaceError('The default branch cannot be renamed or deleted here.');
        const result = await repo.git.run(action, data, { token: repo.token, fullName: repo.fullName, source });
        if (result.ok !== undefined) return { ok: result.ok, output: result.output, status: await repo.git.status() };
        return result;
      }
    }
  }

  return async function workspaceHandler(req, res) {
    res.set('Cache-Control', 'no-store');
    const session = req.github;
    if (!session?.identity || !session.accessToken) return res.status(401).json({ error: 'Separate GitHub sign-in required.' });
    // The shared auth middleware validates the origin, including the Codespaces exception.
    if (req.githubPostVerified !== true || !req.is('application/json')) return res.status(403).json({ error: 'Origin or content type is not allowed.' });
    const identityId = positiveId(session.identity.id);
    const data = req.body;
    if (!data || typeof data.action !== 'string' || data.action.length > 50) return res.status(400).json({ error: 'Invalid workspace action.' });
    if (data.identityId !== identityId) return res.status(409).json({ error: 'GitHub account changed. Sign in again.', code: 'GITHUB_IDENTITY_CHANGED' });
    if (busy.has(identityId)) return res.status(409).json({ error: 'Another workspace operation is running. Try again shortly.' });
    busy.add(identityId);
    const store = new WorkspaceState(join(env.GITHUB_WORKSPACE_DIR || defaultRoot, 'users', String(identityId)));
    const audit = { actor: identityId, action: data.action, repoId: Number(data.repoId) || null };
    try {
      const state = await store.load();
      await store.audit({ ...audit, result: 'started' });
      const result = await dispatch(data, state, store, session);
      await store.audit({ ...audit, result: result?.ok === false ? 'failed' : 'completed' });
      return res.json(result);
    } catch (error) {
      const known = error instanceof WorkspaceError;
      await store.audit({ ...audit, result: 'failed' }).catch(() => {});
      return res.status(known ? error.status : 500).json({ error: known ? error.message : 'Workspace operation failed. Check server configuration and storage.' });
    } finally {
      busy.delete(identityId);
    }
  };
}
