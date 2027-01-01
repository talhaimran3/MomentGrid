import { useEffect, useRef, useState } from 'react';
import { githubSession, githubLogin, githubLogout, workspaceRequest as requestWorkspace } from './githubApi.js';
import './workspace.css';

const sections = ['Overview', 'Repositories', 'File Explorer', 'Branches', 'Commit History', 'Changes & Diffs', 'Git Operations', 'Sync & Rebase', 'Usage & Limits', 'Settings'];
const metrics = [
  ['coreHours', 'Codespaces compute (core-hours)'],
  ['actionsComputeUsd', 'Actions compute (USD)'],
  ['actionsStorageGb', 'Actions storage (GB)']
];

function format(value) {
  return value == null ? 'Unavailable' : typeof value === 'number' ? value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : value;
}

function treeFor(paths) {
  const root = { folders: new Map(), files: [] };
  for (const path of paths) {
    const parts = path.split('/');
    let node = root;
    for (const folder of parts.slice(0, -1)) {
      if (!node.folders.has(folder)) node.folders.set(folder, { folders: new Map(), files: [] });
      node = node.folders.get(folder);
    }
    node.files.push({ path, name: parts[parts.length - 1] });
  }
  return root;
}

function Tree({ node, onOpen, selected, changes, search }) {
  return <ul className="gh-tree">
    {[...node.folders].sort(([a], [b]) => a.localeCompare(b)).map(([name, child]) =>
      <li key={name}><details open={search ? true : undefined}><summary>{name}/</summary>
        <Tree node={child} onOpen={onOpen} selected={selected} changes={changes} search={search} />
      </details></li>
    )}
    {node.files.sort((a, b) => a.name.localeCompare(b.name)).map(file =>
      <li key={file.path}><button title={file.path} className={selected === file.path ? 'gh-file active' : 'gh-file'} onClick={() => onOpen(file.path)}>
        {file.name} <small>{changes.find(change => change.path === file.path)?.index.trim() || changes.find(change => change.path === file.path)?.worktree.trim() || ''}</small>
      </button></li>
    )}
  </ul>;
}

const authMessages = {
  invalid_state: 'GitHub sign-in could not be verified. Try again using the same MomentGrid browser tab.',
  cancelled: 'GitHub sign-in was cancelled.',
  failed: 'GitHub sign-in failed. Check the GitHub App settings and try again.',
  busy: 'Sign-in is temporarily busy. Try again shortly.'
};

export default function GitHubWorkspace() {
  const [auth, setAuth] = useState(null);
  const [authError, setAuthError] = useState(() => authMessages[new URLSearchParams(window.location.search).get('githubAuth')] || '');
  const [authBusy, setAuthBusy] = useState(false);
  const requestVersion = useRef(0);

  async function checkSession() {
    const version = ++requestVersion.current;
    try {
      const result = await githubSession();
      if (requestVersion.current === version) setAuth(result);
    } catch (error) {
      if (requestVersion.current !== version) return;
      setAuth(current => current?.authenticated && error.status !== 401 ? current : { authenticated: false, configured: null });
      setAuthError(error.message);
    }
  }

  useEffect(() => {
    const location = new URL(window.location.href);
    if (location.searchParams.has('githubAuth')) {
      location.searchParams.delete('githubAuth');
      window.history.replaceState(window.history.state, '', location.href);
    }
    checkSession();
    window.addEventListener('focus', checkSession);
    return () => {
      requestVersion.current++;
      window.removeEventListener('focus', checkSession);
    };
  }, []);

  async function signIn() {
    requestVersion.current++;
    setAuthBusy(true);
    setAuthError('');
    try {
      const result = await githubLogin();
      window.location.assign(result.authorizationUrl);
    } catch (error) {
      setAuthError(error.message);
      setAuthBusy(false);
    }
  }

  async function signOut() {
    requestVersion.current++;
    const result = await githubLogout();
    requestVersion.current++;
    setAuth({ authenticated: false, configured: true });
    setAuthError(result.revoked ? '' : 'Signed out locally. GitHub token revocation could not be confirmed; review authorized apps in GitHub settings.');
  }

  function expired(message) {
    requestVersion.current++;
    setAuth({ authenticated: false, configured: true });
    setAuthError(message || 'GitHub session expired. Sign in again.');
  }

  if (auth?.authenticated) return <WorkspaceContent key={auth.identity.id} identity={auth.identity} authWarning={authError} onSignOut={signOut} onExpired={expired} />;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">M</span><strong>MomentGrid</strong></div>
      <nav aria-label="Main navigation"><a className="nav-link" href="/dashboard">Dashboard</a><a className="nav-link" href="/studio">Studio</a><a className="nav-link" href="/connections">Connections</a><a className="nav-active" href="/github-workspace" aria-current="page">GitHub Workspace</a></nav>
      <div className="sidebar-bottom"><span className="workspace-dot" />Private workspace</div>
    </aside>
    <main className="page gh-page">
      <header className="page-heading"><div><h1>GitHub Workspace</h1><p>Connect your GitHub account to manage repositories.</p></div></header>
      <section className="gh-panel gh-signin">
        <h2>Sign in to GitHub</h2>
        <p>Your MomentGrid session is active. GitHub uses a separate sign-in, and only repositories you and the GitHub App can access will be available.</p>
        {authError && <div role="alert" className="notice">{authError}</div>}
        {!auth && <p role="status">Checking GitHub session…</p>}
        {auth?.configured === false && <p>GitHub sign-in is not configured. Set the App client ID, client secret, slug and matching callback URL in the backend.</p>}
        <button className="refresh-button" disabled={!auth?.configured || authBusy} onClick={signIn}>{authBusy ? 'Opening GitHub…' : 'Continue with GitHub'}</button>
        {auth?.configured !== true && <button disabled={authBusy} onClick={checkSession}>Retry</button>}
        <p className="gh-muted">Signing out of GitHub does not sign you out of MomentGrid.</p>
        <a href="https://github.com/settings/apps/authorizations" target="_blank" rel="noreferrer">Manage GitHub App authorizations</a>
      </section>
    </main>
  </div>;
}

function WorkspaceContent({ identity, authWarning, onSignOut, onExpired }) {
  const [section, setSection] = useState('Overview');
  const [overview, setOverview] = useState(null);
  const [accountId, setAccountId] = useState('');
  const [repos, setRepos] = useState([]);
  const [repoId, setRepoId] = useState('');
  const [workspace, setWorkspace] = useState(null);
  const [file, setFile] = useState(null);
  const [draft, setDraft] = useState('');
  const [tabs, setTabs] = useState([]);
  const [search, setSearch] = useState('');
  const [fileSearch, setFileSearch] = useState('');
  const [visibility, setVisibility] = useState('all');
  const [branch, setBranch] = useState('');
  const [history, setHistory] = useState([]);
  const [historyPath, setHistoryPath] = useState('');
  const [contentQuery, setContentQuery] = useState('');
  const [contentResults, setContentResults] = useState(null);
  const [protectedBranches, setProtectedBranches] = useState(null);
  const [diff, setDiff] = useState('');
  const [conflict, setConflict] = useState(null);
  const [sourceId, setSourceId] = useState('');
  const [sourceBranch, setSourceBranch] = useState('main');
  const [usage, setUsage] = useState(null);
  const [manual, setManual] = useState({});
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const dirty = file && draft !== file.content;
  const selected = overview?.selected || [];
  const active = selected.find(repo => String(repo.id) === repoId);
  const status = workspace?.status;
  const changes = status?.changes || [];

  function workspaceRequest(action, data = {}) {
    return requestWorkspace(action, { ...data, identityId: identity.id });
  }

  function canLeave() {
    return !dirty || window.confirm('Discard unsaved editor text? Saved Git changes will remain.');
  }

  async function perform(task) {
    if (busy) return;
    setBusy(true); setError('');
    try { await task(); }
    catch (err) {
      if (err.status === 401 || err.code === 'GITHUB_IDENTITY_CHANGED') onExpired(err.message);
      else setError(err.message);
    }
    finally { setBusy(false); }
  }

  async function loadOverview() {
    const data = await workspaceRequest('overview');
    setOverview(data);
    if (repoId && !data.selected.some(repo => String(repo.id) === repoId)) {
      setRepoId(''); setWorkspace(null); setFile(null); setTabs([]); setDiff(''); setConflict(null); setOutput('');
    }
    if (accountId && data.accounts.some(item => String(item.id) === accountId && !item.disconnected && !item.suspended)) {
      setRepos((await workspaceRequest('discover', { installationId: accountId })).repos);
    }
    return data;
  }

  async function loadWorkspace(id = repoId) {
    if (!id) return;
    const data = await workspaceRequest('workspace', { repoId: id });
    setWorkspace(data);
  }

  async function loadHistory(path, targetBranch) {
    setHistory(await workspaceRequest('history', { repoId, path, branch: targetBranch }));
    setHistoryPath(path || '');
    setSection('Commit History');
  }

  useEffect(() => { perform(loadOverview); }, []);
  useEffect(() => {
    function warn(event) { if (dirty) { event.preventDefault(); event.returnValue = ''; } }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function chooseAccount(id) {
    if (!canLeave()) return;
    setAccountId(id); setRepoId(''); setWorkspace(null); setFile(null); setTabs([]); setRepos([]); setUsage(null); setManual({});
    if (id) perform(async () => setRepos((await workspaceRequest('discover', { installationId: id })).repos));
  }

  function chooseRepo(id) {
    if (!canLeave()) return;
    setRepoId(id); setProtectedBranches(null); setContentResults(null); setHistoryPath(''); setFile(null); setTabs([]); setWorkspace(null); setDiff(''); setConflict(null); setHistory([]);
    if (id) perform(() => loadWorkspace(id));
  }

  async function openFile(path) {
    if (!canLeave()) return;
    await perform(async () => {
      const result = await workspaceRequest('file', { repoId, path });
      setConflict(null); setFile(result); setDraft(result.content); setTabs(items => [...new Set([...items, path])]);
    });
  }

  function command(action, data = {}, confirmMessage, refresh = true) {
    if (dirty && action !== 'save') { setError('Save or discard unsaved editor text first.'); return; }
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    perform(async () => {
      const result = await workspaceRequest(action, { repoId, ...data, confirmed: Boolean(confirmMessage) });
      setOutput(result.output || JSON.stringify(result, null, 2));
      if (result.ok === false) setError('Git operation needs attention. Review the output and changes.');
      if (refresh) await loadWorkspace();
      if (['switchBranch','trackBranch','merge','rebase','pull','syncMerge','syncRebase','continue','abort','renameFile','deleteFile'].includes(action)) {
        setFile(null); setTabs([]); setConflict(null);
      }
    });
  }

  function saveFile() {
    if (!file) return;
    perform(async () => {
      const result = await workspaceRequest(file.missing ? 'createFile' : 'save', { repoId, path: file.path, content: draft, expected: file.revision });
      setFile(await workspaceRequest('file', { repoId, path: file.path })); setConflict(null); setOutput(result.output);
      await loadWorkspace();
    });
  }

  function viewDiff(path, staged = false) {
    perform(async () => {
      const result = await workspaceRequest('diff', { repoId, path, staged });
      setDiff(result.text + (result.truncated ? '\n[Diff truncated]' : '')); setSection('Changes & Diffs');
    });
  }

  function viewConflict(path) {
    if (!canLeave()) return;
    perform(async () => {
      const versions = await workspaceRequest('conflict', { repoId, path });
      const result = versions.working || { path, content: '', missing: true };
      setConflict(versions); setFile(result); setDraft(result.content); setTabs(items => [...new Set([...items, path])]); setSection('File Explorer');
    });
  }

  function loadUsage(save = false) {
    if (!accountId) return;
    perform(async () => {
      const result = await workspaceRequest(save ? 'saveUsage' : 'usage', { installationId: accountId, usage: manual });
      setUsage(result); setManual(result.manual || {});
    });
  }

  const currentRepos = selected.filter(repo => !accountId || String(repo.installationId) === accountId);
  const available = repos.filter(repo => repo.fullName.toLowerCase().includes(search.toLowerCase()) && (visibility === 'all' || (visibility === 'private') === repo.private));
  const readonly = Boolean(workspace?.readOnly);
  const usable = workspace?.opened && !busy;
  const editable = usable && !readonly;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">M</span><strong>MomentGrid</strong></div>
      <nav aria-label="Main navigation"><a className="nav-link" href="/dashboard">Dashboard</a><a className="nav-link" href="/studio">Studio</a><a className="nav-link" href="/connections">Connections</a><a className="nav-active" href="/github-workspace" aria-current="page">GitHub Workspace</a></nav>
      <div className="sidebar-bottom"><span className="workspace-dot" />Private workspace</div>
    </aside>
    <main className="page gh-page">
      <header className="page-heading"><div><h1>GitHub Workspace</h1><p>Manage approved repositories and isolated working copies.</p></div>
        <div className="gh-user-actions">
          <div className="gh-user">{identity.avatar && <img className="gh-avatar" src={identity.avatar} alt="" />}<div><small>GitHub signed in</small><strong>@{identity.login}</strong></div></div>
          <button disabled={busy} onClick={() => { if (canLeave()) perform(onSignOut); }}>Sign out of GitHub</button>
          <button className="refresh-button" disabled={busy} onClick={() => perform(async () => { const refreshed = await loadOverview(); if (refreshed.selected.some(repo => String(repo.id) === repoId)) await loadWorkspace(); })}>Refresh</button>
        </div>
      </header>
      {(error || authWarning) && <div role="alert" className="notice">{error || authWarning}</div>}
      {busy && <p role="status" className="gh-muted">Working… Git operations can take up to two minutes.</p>}
      <div className="gh-toolbar">
        <label>Account / organization<select disabled={busy} value={accountId} onChange={e => chooseAccount(e.target.value)}>
          <option value="">Select installation</option>{overview?.accounts.map(account => <option key={account.id} value={account.id} disabled={account.disconnected || account.suspended}>{account.login} · {account.type}{account.disconnected ? ' (disconnected)' : ''}</option>)}
        </select></label>
        <label>Approved repository<select disabled={busy || !accountId} value={repoId} onChange={e => chooseRepo(e.target.value)}>
          <option value="">Select repository</option>{currentRepos.map(repo => <option key={repo.id} value={repo.id}>{repo.fullName}</option>)}
        </select></label>
        <div className="gh-current"><small>Current branch · {overview?.accounts.some(item => String(item.id) === accountId && !item.disconnected && !item.suspended) ? 'App installed' : 'No active installation'}</small><strong>{status?.branch || '—'}</strong><span>{status ? 'Ahead ' + format(status.ahead) + ' · Behind ' + format(status.behind) : 'Working copy not loaded'}</span></div>
      </div>
      <nav className="gh-tabs" aria-label="Workspace sections">{sections.map(name =>
        <button key={name} className={section === name ? 'active' : ''} onClick={() => setSection(name)}>{name}</button>)}</nav>
      {section === 'Overview' && <div className="gh-panel">
        <div className="gh-metrics">{[['Installed accounts', overview?.accounts.length], ['Discovered repositories (selected account)', accountId ? repos.length : null], ['Selected repositories', selected.length], ['Local branches', status ? workspace.branches.filter(item => !item.name.startsWith('origin/')).length : null], ['Current changed files', status ? changes.length : null], ['Current conflicts', status ? changes.filter(item => item.conflicted).length : null]].map(([label,value]) => <div key={label}><small>{label}</small><strong>{format(value)}</strong></div>)}</div>
        <h2>Connected accounts</h2>{overview?.accounts.map(account => <div className="gh-row" key={account.id}>{account.avatar && <img className="gh-avatar" src={account.avatar} alt="" />}<strong>{account.login}</strong><span>{account.type} · {account.contents} · {account.disconnected ? 'Disconnected' : account.suspended ? 'Suspended' : 'Installed'}</span></div>)}
        <h2>Recently updated selected repositories</h2>
        {[...selected].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 5).map(repo => <div className="gh-row" key={repo.id}><div className="gh-grow"><strong>{repo.fullName}</strong><small>{repo.defaultBranch} · {repo.updatedAt ? new Date(repo.updatedAt).toLocaleDateString() : 'Unknown activity'}</small></div><button disabled={busy} onClick={() => { if (String(repo.installationId) === accountId) chooseRepo(String(repo.id)); else setError('Choose the repository’s installation first.'); }}>Open</button></div>)}
        {usable && <div className="gh-actions"><button onClick={() => setSection('File Explorer')}>Open files</button><button onClick={() => command('fetch')}>Fetch</button><button onClick={() => setSection('Git Operations')}>Pull / push / commit</button><button onClick={() => setSection('Branches')}>Manage branches</button><button onClick={() => setSection('Sync & Rebase')}>Compare repositories</button></div>}
        <p className="gh-muted">Repository counts reflect completed discovery for the selected installation. Unopened repositories are not inspected for local changes.</p>
        {overview?.installUrl && <a href={overview.installUrl} target="_blank" rel="noreferrer">Install GitHub App on an account or organization</a>}
      </div>}
      {section === 'Repositories' && <div className="gh-panel"><h2>Discover repositories</h2>
        <div className="gh-actions"><input placeholder="Search repositories" value={search} onChange={e => setSearch(e.target.value)} /><select value={visibility} onChange={e => setVisibility(e.target.value)}><option value="all">All visibility</option><option value="private">Private</option><option value="public">Public</option></select>
          <button disabled={busy || !accountId} onClick={() => perform(async () => setRepos((await workspaceRequest('discover', { installationId: accountId })).repos))}>Discover / refresh</button></div>
        {!accountId && <p>Select an account above to discover repositories.</p>}
        {available.map(repo => <div className="gh-row" key={repo.id}><div className="gh-grow"><strong>{repo.fullName}</strong><small>{repo.private ? 'Private' : 'Public'} · {repo.defaultBranch} · {repo.updatedAt ? new Date(repo.updatedAt).toLocaleDateString() : 'Unknown activity'}</small></div>
          {selected.some(item => item.id === repo.id) ? <><button disabled={busy} onClick={() => chooseRepo(String(repo.id))}>Open</button><button disabled={busy} onClick={() => { if (canLeave() && window.confirm('Remove workspace selection? Files and the remote repository are retained.')) perform(async () => { await workspaceRequest('remove', { repoId: repo.id, confirmed: true }); if (repoId === String(repo.id)) { setRepoId(''); setWorkspace(null); setFile(null); setTabs([]); } await loadOverview(); }); }}>Remove</button></> : <button disabled={busy} onClick={() => perform(async () => { await workspaceRequest('select', { installationId: accountId, repoId: repo.id }); await loadOverview(); })}>Select</button>}
        </div>)}</div>}
      {active && workspace?.opened === false && <div className="gh-panel"><h2>Open {active.fullName}</h2><p>Create an isolated server-side clone. Large repositories may exceed available storage.</p><button className="refresh-button" disabled={busy} onClick={() => command('clone')}>Clone working copy</button></div>}
      {section === 'File Explorer' && status && <div className="gh-explorer">
        <section className="gh-panel gh-files"><h2>Files</h2><input placeholder="Filter filenames" value={fileSearch} onChange={e => setFileSearch(e.target.value)} /><button disabled={!editable} onClick={() => { const path = window.prompt('New file path (folders are created automatically)'); if (path) command('createFile', { path, content: '' }); }}>New file</button>
          <div className="gh-actions"><input placeholder="Search file contents" value={contentQuery} onChange={e => setContentQuery(e.target.value)} /><button disabled={!usable || !contentQuery.trim()} onClick={() => perform(async () => setContentResults(await workspaceRequest('search', { repoId, query: contentQuery })))}>Search</button></div>{contentResults && <pre className="gh-output">{contentResults.text || 'No matching lines.'}{contentResults.truncated ? '\n[Search truncated]' : ''}</pre>}
          {workspace.truncated && <p className="gh-muted">First 10,000 files shown.</p>}
          <Tree node={treeFor(workspace.paths.filter(path => path.toLowerCase().includes(fileSearch.toLowerCase())))} onOpen={openFile} selected={file?.path} changes={changes} search={fileSearch} />
        </section>
        <section className="gh-panel gh-editor"><div className="gh-editor-tabs">{tabs.map(path => <button key={path} disabled={busy} className={path === file?.path ? 'active' : ''} onClick={() => openFile(path)}>{path.split('/').pop()}{path === file?.path && dirty ? ' •' : ''}</button>)}</div>
          {file ? <><p className="gh-path">{file.path}{file.missing ? ' · Deleted in working copy' : dirty ? ' · Unsaved' : ''}</p>
            {conflict && <div className="gh-conflict"><h3>Conflict versions ({conflict.operation})</h3><p>Stage 2 is the current Git side, stage 3 is the incoming side. During rebase these roles differ from a regular merge.</p>
              {['base','stage2','stage3'].map(key => <details key={key}><summary>{key}</summary><pre>{conflict[key] ?? 'Unavailable / deleted'}</pre><button disabled={!editable || conflict[key] == null} onClick={() => setDraft(conflict[key])}>Use this text</button></details>)}</div>}
            <textarea className="gh-code" value={draft} readOnly={!editable} spellCheck={false} onChange={e => setDraft(e.target.value)} />
            <div className="gh-actions"><button disabled={!editable || (!dirty && !file.missing)} onClick={saveFile}>Save</button><button disabled={!dirty || busy} onClick={() => setDraft(file.content)}>Discard unsaved</button><button disabled={busy} onClick={() => perform(() => loadHistory(file.path))}>History</button><button disabled={busy} onClick={() => viewDiff(file.path)}>Diff</button>
              <button disabled={!editable || dirty || file.missing} onClick={() => { const newPath = window.prompt('New file path', file.path); if (newPath && newPath !== file.path) command('renameFile', { path: file.path, newPath }, 'Rename this file?'); }}>Rename</button>
              <button disabled={!editable || dirty || file.missing} onClick={() => command('deleteFile', { path: file.path }, 'Delete this file from the working copy?')}>Delete</button></div>
          </> : <p className="gh-muted">Select a text file to view or edit.</p>}
        </section>
        <section className="gh-panel"><h2>Source control</h2><Changes changes={changes} editable={editable} busy={busy} command={command} viewDiff={viewDiff} viewConflict={viewConflict} /></section>
      </div>}
      {section === 'Branches' && status && <div className="gh-panel"><h2>Branches</h2><p>Default: {workspace.defaultBranch}. Current: {status.branch || 'Detached HEAD'}. Remote protection is enforced by GitHub.</p><button disabled={!usable} onClick={() => perform(async () => setProtectedBranches(await workspaceRequest('remoteBranches', { repoId })))}>Check remote protection</button>
        <div className="gh-actions"><input placeholder="New / target branch" value={branch} onChange={e => setBranch(e.target.value)} /><button disabled={!editable} onClick={() => command('createBranch', { branch })}>Create & switch</button><button disabled={!usable} onClick={() => command('fetch')}>Fetch</button></div>
        {workspace.branches.map(item => <div className="gh-row" key={item.name}><div className="gh-grow"><strong>{item.name}{protectedBranches?.some(remote => remote.name === item.name.replace(/^origin\//, '') && remote.protected) ? ' · Protected' : ''}</strong><small>{item.commit} · {item.updatedAt}</small></div>{item.name.startsWith('origin/') ? <button disabled={!editable || item.name === 'origin/HEAD'} onClick={() => command('trackBranch', { branch: item.name.slice(7) })}>Track</button> : <>
          <button disabled={!editable || item.name === status.branch} onClick={() => command('switchBranch', { branch: item.name })}>Switch</button><button disabled={!usable} onClick={() => command('compare', { branch: item.name }, null, false)}>Compare</button><button disabled={!usable} onClick={() => perform(() => loadHistory(undefined, item.name))}>History</button><button disabled={!editable || item.name === status.branch || item.name === workspace.defaultBranch} onClick={() => command('deleteBranch', { branch: item.name }, 'Delete this local merged branch?')}>Delete local</button><button disabled={!editable || item.name === workspace.defaultBranch} onClick={() => {const newBranch = window.prompt('New branch name'); if (newBranch) command('renameBranch', { branch: item.name, newBranch }, 'Rename this local branch?');}}>Rename local</button></>}</div>)}</div>}
      {section === 'Commit History' && status && <div className="gh-panel"><h2>Commit history</h2><button disabled={!usable} onClick={() => perform(() => loadHistory())}>Load current branch commits</button>
        {history.map(item => <div className="gh-row" key={item.sha}><div className="gh-grow"><strong>{item.subject}</strong><small>{item.sha.slice(0, 10)} · {item.author} · {item.date}</small></div>{historyPath && <button disabled={!usable} onClick={() => perform(async () => { const version = await workspaceRequest('version', { repoId, path: historyPath, sha: item.sha }); setOutput(version.content); })}>View file version</button>}<a href={'https://github.com/' + active.fullName + '/commit/' + item.sha} target="_blank" rel="noreferrer">GitHub</a></div>)}</div>}
      {section === 'Changes & Diffs' && status && <div className="gh-panel"><h2>Working tree changes</h2><Changes changes={changes} editable={editable} busy={busy} command={command} viewDiff={viewDiff} viewConflict={viewConflict} /><div className="gh-actions"><button disabled={!usable} onClick={() => viewDiff(undefined)}>Unstaged diff</button><button disabled={!usable} onClick={() => viewDiff(undefined, true)}>Staged diff</button></div><pre className="gh-output">{diff || 'No diff loaded.'}</pre></div>}
      {section === 'Git Operations' && status && <div className="gh-panel"><h2>Git operations</h2><p>{active.fullName} · {status.branch || 'Detached HEAD'} · Remote origin</p>
        <div className="gh-actions"><button disabled={!usable} onClick={() => command('fetch')}>Fetch</button><button disabled={!editable} onClick={() => command('pull', {}, 'Fast-forward pull from origin?')}>Pull (fast-forward)</button><button disabled={!editable} onClick={() => command('push', {}, 'Push committed changes to the current branch on GitHub? Existing Actions workflows may run and use account allowance.')}>Push</button>
          <button disabled={!editable} onClick={() => { const message = window.prompt('Commit message for staged changes'); if(message) command('commit', { message }); }}>Commit staged</button></div>
        <div className="gh-actions"><input placeholder="Local branch to integrate" value={branch} onChange={e => setBranch(e.target.value)} /><button disabled={!editable} onClick={() => command('merge', { branch }, 'Merge this branch into the current local branch?')}>Merge</button><button disabled={!editable} onClick={() => command('rebase', { branch }, 'Rebase the current local branch onto this branch? Published history may diverge.')}>Rebase</button></div>
        <ConflictActions status={status} command={command} editable={editable} />
      </div>}
      {section === 'Sync & Rebase' && status && <div className="gh-panel"><h2>Synchronize selected repositories</h2>
        <div className="gh-toolbar"><label>Source repository<select value={sourceId} onChange={e => setSourceId(e.target.value)}><option value="">Select source</option>{selected.filter(repo => String(repo.id) !== repoId).map(repo => <option key={repo.id} value={repo.id}>{repo.fullName}</option>)}</select></label><label>Source branch<input value={sourceBranch} onChange={e => setSourceBranch(e.target.value)} /></label><div className="gh-current"><small>Target (current local branch)</small><strong>{active.fullName}</strong><span>{status.branch}</span></div></div>
        <p>Fetch the source branch into the target working copy. Merge or rebase leaves changes local until you review and push.</p><div className="gh-actions">
          <button disabled={!usable || !sourceId} onClick={() => command('syncCompare', { sourceId, sourceBranch }, null, false)}>Fetch & compare</button>
          <button disabled={!editable || !sourceId} onClick={() => command('syncMerge', { sourceId, sourceBranch }, 'Merge source into target working copy?')}>Merge source</button>
          <button disabled={!editable || !sourceId} onClick={() => command('syncRebase', { sourceId, sourceBranch }, 'Rebase target onto source? This may rewrite local history.')}>Rebase target</button></div>
        <ConflictActions status={status} command={command} editable={editable} />
      </div>}
      {section === 'Usage & Limits' && <div className="gh-panel"><h2>GitHub usage & limits</h2><p>Choose a connected account. Signed-in GitHub user API rate limits are live; billing figures require manual entries from the account's billing dashboard.</p>
        <button disabled={busy || !accountId} onClick={() => loadUsage()}>Load usage</button>
        {usage && <><h3>Signed-in GitHub user API limits</h3>{usage.rateError && <p role="alert">{usage.rateError}</p>}
          {usage.rate && Object.entries(usage.rate).map(([key, value]) => <div className="gh-row" key={key}><strong>{key}</strong><span>{format(value.used)} used · {format(value.remaining)} / {format(value.limit)} remaining · reset {value.reset ? new Date(value.reset * 1000).toLocaleString() : 'Unavailable'}</span>{value.limit > 0 && value.remaining / value.limit < 0.15 && <strong className="gh-warning">Low allowance</strong>}</div>)}
          <h3>Codespaces storage · GitHub billing data</h3>
          {usage.billingError && <p role="alert" className="gh-warning">{usage.billingError}</p>}
          {usage.codespacesStorage?.status === 'available' && <>
            <div className="gh-metrics">
              <div><small>Storage consumed this month</small><strong>{format(usage.codespacesStorage.usedGbMonth)} GB-month</strong></div>
              <div><small>Remaining of {format(usage.codespacesStorage.allowanceGbMonth)} GB-month</small><strong>{format(usage.codespacesStorage.remainingGbMonth)} GB-month</strong></div>
              <div><small>Included allowance consumed</small><strong className={usage.codespacesStorage.percentUsed >= 85 ? 'gh-warning' : ''}>{format(usage.codespacesStorage.percentUsed)}%</strong></div>
              {usage.codespacesStorage.netAmountUsd != null && <div><small>Billable storage amount after discounts</small><strong>\u0024{format(usage.codespacesStorage.netAmountUsd)}</strong></div>}
            </div>
            <div className="gh-storage-track" role="meter" aria-label="Codespaces storage allowance used" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.min(100, Math.max(0, usage.codespacesStorage.percentUsed ?? 0))}>
              <div className={usage.codespacesStorage.percentUsed >= 85 ? 'gh-storage-fill warning' : 'gh-storage-fill'} style={{ width: Math.min(100, Math.max(0, usage.codespacesStorage.percentUsed ?? 0)) + '%' }} />
            </div>
            <h4>Storage breakdown</h4>
            {usage.codespacesStorage.breakdown.map(item => <div className="gh-row" key={item.sku}><strong>{item.sku}</strong><span>{format(item.usedGbMonth)} GB-month</span></div>)}
            <p className="gh-muted">Personal billing account: @{usage.billingAccount}. Billing month: {usage.codespacesStorage.timePeriod?.year && usage.codespacesStorage.timePeriod?.month ? usage.codespacesStorage.timePeriod.year + '-' + String(usage.codespacesStorage.timePeriod.month).padStart(2, '0') + ' UTC' : 'current UTC month'}. Retrieved {usage.codespacesStorage.checkedAt ? new Date(usage.codespacesStorage.checkedAt).toLocaleString() : '—'}.</p>
          </>}
          {usage.codespacesStorage?.status === 'no_data' && <p className="gh-muted">GitHub returned no Codespaces storage line items for this month. MomentGrid is not treating missing line items as zero usage, so remaining storage is not calculated.</p>}
          {usage.codespacesStorage?.status === 'unsupported_unit' && <p className="gh-muted">GitHub returned Codespaces storage with an unrecognized unit ({usage.codespacesStorage.unsupportedUnits.join(', ')}). No balance is calculated.</p>}
          {usage.codespacesStorage?.status === 'incomplete' && <p className="gh-muted">GitHub returned storage line items without a usable gross quantity. No balance is calculated.</p>}
          {!usage.codespacesStorage && !usage.billingError && <p className="gh-muted">Load usage to retrieve the current Codespaces storage summary.</p>}
          <a href={usage.billingUrl} target="_blank" rel="noreferrer">Open personal GitHub billing</a> · <a href="https://docs.github.com/en/billing/reference/product-usage-included" target="_blank" rel="noreferrer">Plan allowances</a>
          <p className="gh-muted">The default 15 GB-month allowance is the target you provided. You can change it below. GitHub supplies the used quantity; the allowance is not automatically inferred from your plan. The billing summary endpoint is in public preview.</p>
          <h3>Other usage and account settings</h3>
          <div className="gh-form"><label>Account plan<select value={manual.plan || ''} onChange={e => setManual({ ...manual, plan: e.target.value })}><option value="">Unknown / select verified plan</option>{Object.entries(overview.plans).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}</select></label>
          <label>Codespaces storage allowance (GB-month)<input type="number" min="0" step="any" value={manual.codespacesAllowanceGbMonth ?? 15} onChange={e => setManual({ ...manual, codespacesAllowanceGbMonth: e.target.value })} /></label>
          {metrics.map(([key,label]) => <label key={key}>{label} used<input type="number" min="0" step="any" value={manual[key] ?? ''} onChange={e => setManual({ ...manual, [key]: e.target.value })} /></label>)}
          <label>Machine cores<input type="number" min="1" value={manual.machineCores ?? ''} onChange={e => setManual({ ...manual, machineCores: e.target.value })} /></label>
          <label>Current spending (USD)<input type="number" min="0" step="any" value={manual.spendingUsd ?? ''} onChange={e => setManual({ ...manual, spendingUsd: e.target.value })} /></label>
          <label>Billing reset date<input type="date" value={manual.resetDate || ''} onChange={e => setManual({ ...manual, resetDate: e.target.value })} /></label></div>
          <button disabled={busy} onClick={() => loadUsage(true)}>Save manual figures</button><div className="gh-metrics">{metrics.map(([key,label]) => <div key={key}><small>{label} remaining (estimated)</small><strong>{format(usage.remaining[key])}</strong><small>Included: {format(usage.allowance?.[key])}{usage.warnings.includes(key) ? ' · Approaching limit' : ''}</small></div>)}</div>
          <p>Estimated remaining machine runtime: {format(usage.machineHours)} hours. Actual machine runtime: unavailable. Account expiration: unavailable. Billing reset: {usage.manual?.resetDate || 'Unavailable'}.</p><p className="gh-muted">Recorded {usage.manual?.recordedAt ? new Date(usage.manual.recordedAt).toLocaleString() : 'never'}.</p></>}
      </div>}
      {section === 'Settings' && <div className="gh-panel"><h2>GitHub App settings</h2><p>Install the app with Metadata read and Contents read/write, selecting only approved repositories. You are signed in as @{identity.login}. GitHub determines which installations and repositories you may access.</p>{overview?.installUrl && <a href={overview.installUrl} target="_blank" rel="noreferrer">Manage installations</a>}
        {overview?.accounts.map(account => <div className="gh-row" key={account.id}><strong>{account.login}</strong><span>{account.disconnected ? 'Disconnected locally' : account.suspended ? 'Suspended' : 'Installed'}</span>
          <button disabled={busy || account.suspended} onClick={() => { if (canLeave() && window.confirm(account.disconnected ? 'Enable this installation locally?' : 'Disconnect locally? Working files remain.')) perform(async () => { await workspaceRequest(account.disconnected ? 'reconnect' : 'disconnect', { installationId: account.id, confirmed: true }); setAccountId(''); setRepoId(''); setWorkspace(null); setRepos([]); setFile(null); setTabs([]); await loadOverview(); }); }}>{account.disconnected ? 'Reconnect' : 'Disconnect locally'}</button></div>)}
        <p>To revoke GitHub access, uninstall the app in GitHub settings. MomentGrid never force-pushes or automatically discards changes.</p></div>}
      {!status && ['File Explorer','Branches','Commit History','Changes & Diffs','Git Operations','Sync & Rebase'].includes(section) && <div className="gh-panel">Choose and open an approved repository first.</div>}
      {status?.operation && <div className="notice" role="status">{status.operation} in progress · {changes.filter(item => item.conflicted).length} unresolved conflicts. Inspect Changes & Diffs before continuing.</div>}
      {output && <div className="gh-panel"><h2>Operation output</h2><pre className="gh-output">{output}</pre><button onClick={() => setOutput('')}>Clear output</button></div>}
    </main>
  </div>;
}

function Changes({ changes, editable, busy, command, viewDiff, viewConflict }) {
  if (!changes.length) return <p className="gh-muted">Working copy is clean.</p>;
  return <div className="gh-changes">{changes.map(change => <div className="gh-change" key={change.path}><strong>{change.index}{change.worktree} {change.path}</strong><div className="gh-actions">
    {change.conflicted && <button disabled={busy} onClick={() => viewConflict(change.path)}>Resolve</button>}
    <button disabled={!editable} onClick={() => command('stage', { path: change.path })}>Stage</button>
    <button disabled={!editable || change.index === ' ' || change.index === '?'} onClick={() => command('unstage', { path: change.path })}>Unstage</button>
    <button disabled={busy} onClick={() => viewDiff(change.path, change.index !== ' ' && change.index !== '?')}>Diff</button>
  </div></div>)}</div>;
}

function ConflictActions({ status, command, editable }) {
  if (!status.operation) return null;
  return <div className="notice"><p>{status.operation} in progress. Review, save and stage resolved files first.</p><div className="gh-actions"><button disabled={!editable || status.changes.some(change => change.conflicted)} onClick={() => command('continue', {}, 'Continue the current Git operation?')}>Continue</button><button disabled={!editable} onClick={() => command('abort', {}, 'Abort this operation? Conflict-resolution edits may be discarded.')}>Abort operation</button></div></div>;
}
