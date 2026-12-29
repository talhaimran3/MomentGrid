import { execFile } from 'node:child_process';
import { accessSync, constants, statSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const backendRoot = fileURLToPath(new URL('../../', import.meta.url));

function configError() {
  const error = new Error('Media Python executable is not usable.');
  error.code = 'MEDIA_PYTHON_INVALID';
  error.publicDetail = 'Set MOMENTGRID_PYTHON_PATH in backend/.env to an executable Python interpreter, not a directory. Restart every media worker.';
  return error;
}

function absoluteIfPath(value, root) {
  return isAbsolute(value) || value.includes('/') || value.includes('\\') ? resolve(root, value) : value;
}

function isDirectory(path) {
  try { return statSync(path).isDirectory(); }
  catch { return false; }
}

function isExecutable(path) {
  try {
    if (!statSync(path).isFile()) return false;
    accessSync(path, constants.X_OK);
    return true;
  } catch { return false; }
}

function checked(value, root) {
  const command = absoluteIfPath(value, root);
  if (isAbsolute(command) && !isExecutable(command)) throw configError();
  return command;
}

export function resolveMediaPython(env = process.env, root = backendRoot) {
  const explicit = env.MOMENTGRID_PYTHON_PATH?.trim();
  if (explicit) return checked(explicit, root);

  const legacy = env.PYTHON_PATH?.trim();
  const local = resolve(root, '.venv-media', 'bin', 'python');

  // Codespaces exports PYTHON_PATH as an installation directory, not an executable.
  // Do not try to spawn that directory or follow the venv symlink to system Python.
  if (legacy && isDirectory(absoluteIfPath(legacy, root))) {
    if (isExecutable(local)) return local;
    throw configError();
  }
  if (legacy) return checked(legacy, root);
  if (isExecutable(local)) return local;
  return 'python';
}

export async function runMediaPython(args, options = {}) {
  try {
    return await run(resolveMediaPython(options.env || process.env), args, options);
  } catch (error) {
    // Spawn failures have no stderr. Emit an actionable, credential-free diagnostic.
    if (['EACCES', 'ENOENT', 'ENOTDIR'].includes(error.code)) {
      error.publicDetail = 'Unable to start Python. Check MOMENTGRID_PYTHON_PATH and execution/traversal permissions for the interpreter and media working directory. Restart every media worker.';
    }
    throw error;
  }
}
