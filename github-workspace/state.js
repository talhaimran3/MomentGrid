import { mkdir, readFile, writeFile, rename, appendFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { randomBytes } from 'node:crypto';

export class WorkspaceState {
  constructor(root) {
    this.root = resolve(root);
  }

  async init() {
    await mkdir(this.root, { recursive: true, mode: 0o700 });
  }

  async load() {
    await this.init();
    try {
      return JSON.parse(await readFile(join(this.root, 'state.json'), 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      return { repos: {}, disabled: [], usage: {} };
    }
  }

  async save(state) {
    await this.init();
    const temp = join(this.root, 'state-' + randomBytes(8).toString('hex'));
    await writeFile(temp, JSON.stringify(state, null, 2), { mode: 0o600, flag: 'wx' });
    await rename(temp, join(this.root, 'state.json'));
  }

  async audit(event) {
    await this.init();
    await appendFile(join(this.root, 'audit.jsonl'), JSON.stringify({ time: new Date().toISOString(), ...event }) + '\n', { mode: 0o600 });
  }

  repoPath(installationId, repoId) {
    return join(this.root, 'repositories', String(installationId) + '-' + String(repoId));
  }
}
