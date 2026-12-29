import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { resolveMediaPython, runMediaPython } from '../src/config/media-python.js';

test('Codespaces directory cannot override dedicated executable or local venv', async () => {
  const root = await mkdtemp(join(tmpdir(), 'momentgrid-python-test-'));
  try {
    const installation = join(root, 'python-installation');
    await mkdir(installation);
    const bin = join(root, '.venv-media', 'bin');
    await mkdir(bin, { recursive: true });
    const venv = join(bin, 'python');
    await symlink(process.execPath, venv);
    assert.equal(resolveMediaPython({ PYTHON_PATH: installation }, root), venv);
    assert.equal(resolveMediaPython({ PYTHON_PATH: installation, MOMENTGRID_PYTHON_PATH: '.venv-media/bin/python' }, root), venv);
    assert.equal(resolveMediaPython({ PYTHON_PATH: process.execPath }, root), process.execPath);
    assert.equal(resolveMediaPython({}, root), venv);
    assert.throws(() => resolveMediaPython({ MOMENTGRID_PYTHON_PATH: installation }, root), { code: 'MEDIA_PYTHON_INVALID' });
    const nonexecutable = join(root, 'not-executable');
    await writeFile(nonexecutable, 'example', { mode: 0o600 });
    assert.throws(() => resolveMediaPython({ MOMENTGRID_PYTHON_PATH: nonexecutable }, root), { code: 'MEDIA_PYTHON_INVALID' });
    await rm(venv);
    assert.throws(() => resolveMediaPython({ PYTHON_PATH: installation }, root), { code: 'MEDIA_PYTHON_INVALID' });
    assert.equal(resolveMediaPython({}, root), 'python');
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('actual child process runs with dedicated configuration despite a directory in legacy env', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'momentgrid-python-cwd-'));
  try {
    const env = { ...process.env, PYTHON_PATH: cwd, MOMENTGRID_PYTHON_PATH: process.execPath };
    const output = await runMediaPython(['-e', 'process.stdout.write("ready")'], { env, cwd, timeout: 5000 });
    assert.equal(output.stdout, 'ready');
    await assert.rejects(runMediaPython(['-V'], { env: { ...env, MOMENTGRID_PYTHON_PATH: cwd }, cwd }), error => error.code === 'MEDIA_PYTHON_INVALID' && error.publicDetail.includes('MOMENTGRID_PYTHON_PATH'));
  } finally { await rm(cwd, { recursive: true, force: true }); }
});
