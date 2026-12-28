import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { githubApp, WorkspaceError, positiveId } from './app-auth.js';
import { GitWorkspace, githubUrl } from './git-workspace.js';
import { WorkspaceState } from './state.js';
import { plans, manualUsage, usageSummary } from './usage.js';

const defaultRoot = fileURLToPath(new URL('../backend/storage/github-workspace/', import.meta.url));
const confirmations = new Set(['deleteFile', 'renameFile', 'pull', 'push', 'deleteBranch', 'renameBranch', 'merge', 'rebase', 'continue', 'abort', 'syncMerge', 'syncRebase', 'remove', 'disconnect']);

export function createWorkspaceHandler(env = process.env, app = githubApp(env), store) {
  const ownerKey = createHash('sha256').update(env.GITHUB_WORKSPACE_EMAIL?.trim().toLowerCase() || '').digest('hex');
  store ||= new WorkspaceState(join(env.GITHUB_WORKSPACE_DIR || defaultRoot, ownerKey));
  let busy = false;

  function allowedAccount(item) {
    const owners = (env.GITHUB_WORKSPACE_ACCOUNTS || '').split(',').map(name => name.trim().toLowerCase()).filter(Boolean);
    return owners.includes(item.login?.toLowerCase());
  }

  async function account(id, state, allowDisabled = false) {
    const item = (await app.installations()).find(item => item.id === positiveId(id) && allowedAccount(item));
    if (!item || item.suspended || (!allowDisabled && state.disabled.includes(item.id))) {
      throw new WorkspaceError('Installation is unavailable, suspended or disconnected.', 403);
    }
    return item;
  }

  async function selected(id, state, write = false) {
    const key = String(positiveId(id));
    const entry = state.repos[key];
    if (!entry) throw new WorkspaceError('Select this repository explicitly before opening it.', 403);
    const installation = await account(entry.installationId, state);
    if (write && installation.contents !== 'write') throw new WorkspaceError('Installation does not have Contents write access.', 403);
    const token = await app.token(installation.id, Number(key), write);
    const repo = await app.repository(Number(key), token);
    if (repo.id !== Number(key)) throw new WorkspaceError('Repository identity does not match.', 403);
    githubUrl(repo.full_name);
    if (write && repo.archived) throw new WorkspaceError('Archived repositories are read only.', 403);
    return {
      token, fullName: repo.full_name, defaultBranch: repo.default_branch,
      readOnly: repo.archived || installation.contents !== 'write',
      git: new GitWorkspace(store.repoPath(installation.id, repo.id), {
        authorName: env.GITHUB_WORKSPACE_GIT_NAME || 'MomentGrid Workspace',
        authorEmail: env.GITHUB_WORKSPACE_GIT_EMAIL || 'momentgrid-workspace@users.noreply.github.com'
      })
    };
  }

  async function dispatch(data, state) {
    const action = data.action;
    if (confirmations.has(action) && data.confirmed !== true) throw new WorkspaceError('Confirmation is required.');
    if (action === 'overview') {
      const accounts = app.configured
        ? (await app.installations()).filter(allowedAccount).map(item => ({ ...item, disconnected: state.disabled.includes(item.id) }))
        : [];
      return { configured: app.configured, installUrl: app.installUrl, accounts, selected: Object.values(state.repos), plans };
    }
    if (action === 'discover') {
      const installation = await account(data.installationId, state);
      const repos = await app.repos(installation.id);
      return { repos: repos.map(repo => ({ ...repo, selected: Boolean(state.repos[String(repo.id)]) })) };
    }
    if (action === 'select') {
      const installation = await account(data.installationId, state);
      const id = positiveId(data.repoId);
      const repo = (await app.repos(installation.id)).find(item => item.id === id);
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
      const item = await account(data.installationId, state, true);
      state.disabled = state.disabled.filter(id => id !== item.id);
      if (action === 'disconnect') state.disabled.push(item.id);
      await store.save(state);
      return { ok: true, output: action === 'disconnect' ? 'Installation disabled locally. Revoke access in GitHub to uninstall it.' : 'Installation enabled locally.' };
    }
    if (action === 'usage' || action === 'saveUsage') {
      const item = await account(data.installationId, state);
      if (action === 'saveUsage') {
        try { state.usage[String(item.id)] = manualUsage(data.usage); }
        catch (error) { throw new WorkspaceError(error.message); }
        await store.save(state);
      }
      let rate = null;
      let rateError = null;
      try {
        const result = await app.rateLimit(await app.token(item.id));
        rate = result.resources;
      } catch (error) {
        rateError = error instanceof WorkspaceError ? error.message : 'Rate-limit information unavailable.';
      }
      const login = encodeURIComponent(item.login);
      const billingUrl = item.type === 'Organization'
        ? 'https://github.com/organizations/' + login + '/settings/billing'
        : 'https://github.com/settings/billing';
      return { rate, rateError, billingUrl, ...usageSummary(state.usage[String(item.id)]) };
    }
    const writeActions = new Set(['save', 'createFile', 'renameFile', 'deleteFile', 'stage', 'unstage', 'commit', 'push', 'createBranch', 'switchBranch', 'trackBranch', 'renameBranch', 'deleteBranch', 'merge', 'rebase', 'continue', 'abort', 'syncMerge', 'syncRebase', 'pull']);
    const needsWrite = writeActions.has(action);
    const remoteWrite = action === 'push';
    const repo = await selected(data.repoId, state, remoteWrite);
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
          source = await selected(data.sourceId, state);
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
    const owner = env.GITHUB_WORKSPACE_EMAIL?.trim().toLowerCase();
    if (!owner) return res.status(503).json({ error: 'Set GITHUB_WORKSPACE_EMAIL to the Google account authorized to manage GitHub.' });
    if (req.user?.email?.toLowerCase() !== owner) return res.status(403).json({ error: 'This session cannot manage GitHub repositories.' });
    const origin = new URL(env.FRONTEND_ORIGIN || 'http://localhost:5173').origin;
    if (req.get('origin') !== origin || !req.is('application/json')) return res.status(403).json({ error: 'Origin or content type is not allowed.' });
    if (busy) return res.status(409).json({ error: 'Another workspace operation is running. Try again shortly.' });
    const data = req.body;
    if (!data || typeof data.action !== 'string' || data.action.length > 50) return res.status(400).json({ error: 'Invalid workspace action.' });
    busy = true;
    try {
      const state = await store.load();
      const audit = { actor: owner, action: data.action, repoId: Number(data.repoId) || null };
      await store.audit({ ...audit, result: 'started' });
      const result = await dispatch(data, state);
      await store.audit({ ...audit, result: result?.ok === false ? 'failed' : 'completed' });
      return res.json(result);
    } catch (error) {
      const known = error instanceof WorkspaceError;
      await store.audit({ actor: owner, action: data.action, repoId: Number(data.repoId) || null, result: 'failed' }).catch(() => {});
      return res.status(known ? error.status : 500).json({ error: known ? error.message : 'Workspace operation failed. Check server configuration and storage.' });
    } finally {
      busy = false;
    }
  };
}
