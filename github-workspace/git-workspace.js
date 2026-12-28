import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { lstat, mkdir, readFile, writeFile, rename, unlink } from 'node:fs/promises';
import { join, resolve, dirname, isAbsolute } from 'node:path';
import { WorkspaceError } from './app-auth.js';

const execute = promisify(execFile);
const MAX_FILE = 500_000;

export function branchName(value) {
  if (typeof value !== 'string' || value.length > 150 ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/.test(value) ||
      value.includes('..') || value.split('/').some(part => !part || part.startsWith('.') || part.endsWith('.lock') || part.endsWith('.'))) {
    throw new WorkspaceError('Invalid or unsupported branch name.');
  }
  return value;
}

export function githubUrl(fullName) {
  if (typeof fullName !== 'string' || !/^[a-zA-Z0-9-]+\/[a-zA-Z0-9_.-]+$/.test(fullName) ||
      fullName.split('/').some(part => part === '.' || part === '..')) {
    throw new WorkspaceError('Invalid GitHub repository name.');
  }
  return 'https://github.com/' + fullName + '.git';
}

export function validatePath(path) {
  if (typeof path !== 'string' || !path || path.length > 1000 || isAbsolute(path) ||
      path.includes('\\') || /[\x00-\x1f\x7f]/.test(path) ||
      path.split('/').some(part => !part || part === '.' || part === '..' || part.toLowerCase() === '.git')) {
    throw new WorkspaceError('Invalid repository file path.');
  }
  return path;
}

async function exists(path) {
  try { return await lstat(path); } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

// Reject symlinks, submodule directories, and Git metadata in any path component.
async function safePath(root, path, allowMissing = false) {
  const parts = validatePath(path).split('/');
  let current = root;
  for (let i = 0; i < parts.length; i++) {
    current = join(current, parts[i]);
    const info = await exists(current);
    if (!info) {
      if (allowMissing) continue;
      throw new WorkspaceError('File does not exist.', 404);
    }
    if (info.isSymbolicLink()) throw new WorkspaceError('Symbolic links cannot be opened or edited.');
    if (i < parts.length - 1 && (!info.isDirectory() || await exists(join(current, '.git')))) {
      throw new WorkspaceError('Unsupported directory or submodule.');
    }
    if (i === parts.length - 1 && !info.isFile()) throw new WorkspaceError('Only regular files can be opened.');
  }
  return current;
}

function textFile(bytes) {
  try {
    if (bytes.includes(0)) throw new Error();
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new WorkspaceError('Binary or non-UTF-8 files cannot be edited.');
  }
}

export class GitWorkspace {
  constructor(root, { authorName = 'MomentGrid Workspace', authorEmail = 'momentgrid-workspace@users.noreply.github.com' } = {}) {
    this.root = resolve(root);
    this.authorName = authorName;
    this.authorEmail = authorEmail;
  }

  async git(args, { token, cwd = this.root, localTest = false } = {}) {
    // The child receives no application secrets, config is ephemeral, and no shell is used.
    const settings = {
      'core.hooksPath': '/dev/null', 'core.fsmonitor': 'false',
      'core.attributesFile': '/dev/null', 'credential.helper': '',
      'protocol.allow': 'never', 'protocol.https.allow': 'always',
      'protocol.file.allow': localTest ? 'always' : 'never', 'http.followRedirects': 'false',
      'submodule.recurse': 'false', 'fetch.recurseSubmodules': 'false',
      'push.recurseSubmodules': 'no', 'commit.gpgSign': 'false', 'tag.gpgSign': 'false',
      'user.name': this.authorName, 'user.email': this.authorEmail,
      'core.autocrlf': 'false'
    };
    if (token) {
      settings['http.https://github.com/.extraHeader'] = 'Authorization: Basic ' +
        Buffer.from('x-access-token:' + token).toString('base64');
    }
    const env = {
      PATH: process.env.PATH, HOME: this.root, LANG: 'C.UTF-8',
      GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
      GIT_TERMINAL_PROMPT: '0', GIT_EDITOR: 'true', GIT_SEQUENCE_EDITOR: 'true',
      GIT_CONFIG_COUNT: String(Object.keys(settings).length)
    };
    Object.entries(settings).forEach(([key, value], index) => {
      env['GIT_CONFIG_KEY_' + index] = key;
      env['GIT_CONFIG_VALUE_' + index] = value;
    });
    function sanitize(value) {
      let result = String(value || '').split(this.root).join('[workspace]');
      if (token) {
        result = result.split(token).join('[redacted]');
        result = result.split(Buffer.from('x-access-token:' + token).toString('base64')).join('[redacted]');
      }
      return result.slice(0, 12000);
    }
    try {
      const flags = args[0] === 'check-ignore' ? ['--no-pager'] : ['--no-pager', '--literal-pathspecs'];
      const { stdout, stderr } = await execute('git', [...flags, ...args], {
        cwd, env, timeout: 120000, maxBuffer: 8 * 1024 * 1024, encoding: 'utf8'
      });
      return { ok: true, stdout, output: sanitize.call(this, stdout + stderr) };
    } catch (error) {
      return { ok: false, code: error.code, stdout: String(error.stdout || ''), output: sanitize.call(this, [error.stdout, error.stderr].filter(Boolean).join('\n')) || 'Git operation failed or timed out.' };
    }
  }

  async must(args, options) {
    const result = await this.git(args, options);
    if (!result.ok) throw new WorkspaceError(result.output || 'Git operation failed.', 409);
    return result.stdout;
  }

  async opened() {
    return Boolean(await exists(join(this.root, '.git')));
  }

  async clone(fullName, token) {
    if (await this.opened()) throw new WorkspaceError('Repository already opened.');
    await mkdir(dirname(this.root), { recursive: true, mode: 0o700 });
    if (await exists(this.root)) throw new WorkspaceError('Workspace directory already exists. Ask the operator to inspect it.', 409);
    return this.git(['clone', '--no-recurse-submodules', '--', githubUrl(fullName), this.root], { token, cwd: dirname(this.root) });
  }

  async checkRemote(fullName) {
    const actual = (await this.must(['remote', 'get-url', 'origin'])).trim();
    if (actual !== githubUrl(fullName)) throw new WorkspaceError('Repository URL changed. Operator review is required.', 409);
  }

  async status() {
    const branch = (await this.must(['branch', '--show-current'])).trim();
    const head = (await this.git(['rev-parse', 'HEAD'])).stdout.trim();
    const raw = await this.must(['status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all']);
    const changes = raw.split('\0').filter(Boolean).map(line => ({
      index: line[0], worktree: line[1], path: line.slice(3),
      conflicted: ['DD', 'AU', 'UD', 'UA', 'DU', 'AA', 'UU'].includes(line.slice(0, 2))
    }));
    const tracking = await this.git(['rev-list', '--left-right', '--count', 'HEAD...@{upstream}']);
    const counts = tracking.ok ? tracking.stdout.trim().split(/\s+/).map(Number) : [];
    let operation = null;
    if (await exists(join(this.root, '.git', 'MERGE_HEAD'))) operation = 'merge';
    if (await exists(join(this.root, '.git', 'rebase-merge')) || await exists(join(this.root, '.git', 'rebase-apply'))) operation = 'rebase';
    return { branch, head, changes, ahead: counts[0] ?? null, behind: counts[1] ?? null, operation };
  }

  async requireClean() {
    const state = await this.status();
    if (state.changes.length || state.operation) throw new WorkspaceError('Commit or resolve existing changes before this operation.', 409);
    if (!state.branch) throw new WorkspaceError('Switch to a named branch first.', 409);
    return state;
  }

  async files() {
    const result = await this.must(['ls-files', '-z', '--cached', '--others', '--exclude-standard']);
    const paths = [...new Set(result.split('\0').filter(Boolean))];
    return { paths: paths.slice(0, 10000), truncated: paths.length > 10000 };
  }

  async ensureNotIgnored(path) {
    validatePath(path);
    const result = await this.git(['check-ignore', '--', './' + path]);
    if (result.ok) throw new WorkspaceError('Ignored files are outside the editor workspace.');
    if (result.code !== 1) throw new WorkspaceError('Unable to verify file ignore rules.', 409);
  }

  async file(path) {
    await this.ensureNotIgnored(path);
    const location = await safePath(this.root, path);
    const info = await lstat(location);
    if (info.size > MAX_FILE) throw new WorkspaceError('File exceeds the 500 KB editor limit.');
    const bytes = await readFile(location);
    return { path, content: textFile(bytes), revision: createHash('sha256').update(bytes).digest('hex') };
  }

  async save(path, content, create = false, expected) {
    if (typeof content !== 'string' || Buffer.byteLength(content) > MAX_FILE || content.includes('\0')) throw new WorkspaceError('Text exceeds the file editor limit.');
    await this.ensureNotIgnored(path);
    const location = await safePath(this.root, path, create);
    if (create && await exists(location)) throw new WorkspaceError('File already exists.', 409);
    if (!create) {
      const current = await this.file(path);
      if (typeof expected !== 'string' || current.revision !== expected) {
        throw new WorkspaceError('File changed since it was opened. Reopen before saving.', 409);
      }
    }
    await mkdir(dirname(location), { recursive: true });
    await writeFile(location, content, { flag: create ? 'wx' : 'w' });
    return { ok: true, output: create ? 'File created in working copy.' : 'File saved to working copy.' };
  }

  async rename(from, to) {
    await this.ensureNotIgnored(from);
    await this.ensureNotIgnored(to);
    const source = await safePath(this.root, from);
    const target = await safePath(this.root, to, true);
    if (await exists(target)) throw new WorkspaceError('Destination already exists.', 409);
    await mkdir(dirname(target), { recursive: true });
    await rename(source, target);
    return { ok: true, output: 'File renamed in working copy.' };
  }

  async delete(path) {
    await this.ensureNotIgnored(path);
    await unlink(await safePath(this.root, path));
    return { ok: true, output: 'File deleted from working copy.' };
  }

  async branches() {
    const raw = await this.must(['for-each-ref', '--format=%(refname:short)%09%(objectname:short)%09%(committerdate:iso-strict)', 'refs/heads', 'refs/remotes/origin']);
    return raw.trim().split('\n').filter(Boolean).map(line => {
      const [name, commit, updatedAt] = line.split('\t');
      return { name, commit, updatedAt };
    });
  }

  async history(path, branch) {
    const args = ['log', '-n', '50', '--format=%H%x09%aI%x09%an%x09%s'];
    if (branch) args.push('refs/heads/' + branchName(branch));
    if (path) args.push('--', validatePath(path));
    const result = await this.git(args);
    if (!result.ok && (await this.status()).head) throw new WorkspaceError(result.output, 409);
    return result.stdout.trim().split('\n').filter(Boolean).map(line => {
      const [sha, date, author, ...subject] = line.split('\t');
      return { sha, date, author, subject: subject.join('\t') };
    });
  }

  async search(query) {
    if (typeof query !== 'string' || !query.trim() || query.length > 200 || /[\r\n\0]/.test(query)) {
      throw new WorkspaceError('Enter a search term of up to 200 characters.');
    }
    const result = await this.git(['grep', '-n', '-I', '-F', '--untracked', '--exclude-standard', '-e', query, '--']);
    if (!result.ok && result.code !== 1) throw new WorkspaceError(result.output, 409);
    return { text: result.stdout.slice(0, 100000), truncated: result.stdout.length > 100000 };
  }

  async version(path, sha) {
    validatePath(path);
    if (typeof sha !== 'string' || !/^[a-f0-9]{40}$/.test(sha)) throw new WorkspaceError('Invalid commit hash.');
    const text = await this.must(['show', sha + ':' + path]);
    if (Buffer.byteLength(text) > MAX_FILE || text.includes('\0') || text.includes('\ufffd')) throw new WorkspaceError('Binary or oversized version cannot be displayed.');
    return { path, sha, content: text };
  }

  async diff(path, staged = false) {
    const args = ['diff', '--no-ext-diff', '--no-textconv', '--no-renames'];
    if (staged) args.push('--cached');
    if (path) args.push('--', validatePath(path));
    const result = await this.git(args);
    if (!result.ok) throw new WorkspaceError(result.output, 409);
    return { text: result.stdout.slice(0, 150000), truncated: result.stdout.length > 150000 };
  }

  async conflict(path) {
    validatePath(path);
    const state = await this.status();
    if (!state.changes.some(change => change.path === path && change.conflicted)) throw new WorkspaceError('File is not conflicted.');
    const versions = {};
    for (const [key, number] of [['base', 1], ['stage2', 2], ['stage3', 3]]) {
      const result = await this.git(['show', ':' + number + ':' + path]);
      versions[key] = result.ok && Buffer.byteLength(result.stdout) <= MAX_FILE && !result.stdout.includes('\0') && !result.stdout.includes('\ufffd') ? result.stdout : null;
    }
    let working = null;
    try { working = await this.file(path); } catch (error) { if (error.status !== 404) throw error; }
    return { ...versions, working, operation: state.operation };
  }

  async compare(ref) {
    const common = await this.git(['merge-base', 'HEAD', ref]);
    if (!common.ok) throw new WorkspaceError('No common history is available.', 409);
    const counts = (await this.must(['rev-list', '--left-right', '--count', 'HEAD...' + ref])).trim().split(/\s+/).map(Number);
    const files = (await this.must(['diff', '--name-status', '--no-renames', common.stdout.trim(), ref])).slice(0, 100000);
    return { common: common.stdout.trim(), ahead: counts[0], behind: counts[1], files };
  }

  async run(action, data, { token, fullName, source } = {}) {
    const current = await this.status();
    switch (action) {
      case 'fetch':
        return this.git(['fetch', '--no-tags', '--no-recurse-submodules', 'origin'], { token });
      case 'pull':
        await this.requireClean();
        {
          const fetched = await this.git(['fetch', '--no-tags', '--no-recurse-submodules', 'origin', branchName(current.branch)], { token });
          if (!fetched.ok) return fetched;
          return this.git(['merge', '--ff-only', '--no-overwrite-ignore', 'FETCH_HEAD']);
        }
      case 'push':
        await this.requireClean();
        return this.git(['push', '--set-upstream', 'origin', 'HEAD:refs/heads/' + branchName(current.branch)], { token });
      case 'stage':
        if (!current.changes.some(change => change.path === data.path)) throw new WorkspaceError('Choose an exact changed file.');
        return this.git(['add', '--', validatePath(data.path)]);
      case 'unstage':
        return this.git(['restore', '--staged', '--', validatePath(data.path)]);
      case 'commit':
        if (current.operation) throw new WorkspaceError('Finish merge or rebase using Continue.');
        if (typeof data.message !== 'string' || !data.message.trim() || data.message.length > 1000) throw new WorkspaceError('Enter a valid commit message.');
        return this.git(['commit', '-m', data.message.trim()]);
      case 'createBranch':
        await this.requireClean();
        return this.git(['switch', '--no-overwrite-ignore', '-c', branchName(data.branch)]);
      case 'switchBranch':
        await this.requireClean();
        return this.git(['switch', '--no-overwrite-ignore', branchName(data.branch)]);
      case 'trackBranch':
        await this.requireClean();
        return this.git(['switch', '--no-overwrite-ignore', '--track', 'origin/' + branchName(data.branch)]);
      case 'renameBranch':
        await this.requireClean();
        return this.git(['branch', '-m', branchName(data.branch), branchName(data.newBranch)]);
      case 'deleteBranch':
        await this.requireClean();
        return this.git(['branch', '-d', branchName(data.branch)]);
      case 'compare':
        return this.compare('refs/heads/' + branchName(data.branch));
      case 'merge':
      case 'rebase':
        await this.requireClean();
        return this.git(action === 'merge' ? ['merge', '--no-overwrite-ignore', 'refs/heads/' + branchName(data.branch)] : ['rebase', 'refs/heads/' + branchName(data.branch)]);
      case 'continue':
        if (!current.operation) throw new WorkspaceError('No merge or rebase in progress.');
        if (current.changes.some(change => change.conflicted)) throw new WorkspaceError('Resolve and stage every conflict first.');
        return this.git([current.operation, '--continue']);
      case 'abort':
        if (!current.operation) throw new WorkspaceError('No merge or rebase in progress.');
        return this.git([current.operation, '--abort']);
      case 'syncCompare':
      case 'syncMerge':
      case 'syncRebase': {
        if (action !== 'syncCompare') await this.requireClean();
        const ref = 'refs/momentgrid/source';
        const fetched = await this.git(['fetch', '--no-tags', '--no-recurse-submodules', githubUrl(source.fullName), 'refs/heads/' + branchName(data.sourceBranch) + ':' + ref], { token: source.token });
        if (!fetched.ok) return fetched;
        if (action === 'syncCompare') return this.compare(ref);
        return this.git(action === 'syncMerge' ? ['merge', '--no-overwrite-ignore', ref] : ['rebase', ref]);
      }
      default:
        throw new WorkspaceError('Unsupported Git operation.');
    }
  }
}
