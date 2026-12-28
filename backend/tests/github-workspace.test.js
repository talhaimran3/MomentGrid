import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';

test('GitHub Workspace endpoint uses the existing session and checks operator and Origin', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'mg-http-'));
  const env = {
    JWT_SECRET: 'test-only-session-secret-long-enough',
    GITHUB_WORKSPACE_EMAIL: 'talhatlh3@gmail.com',
    GITHUB_WORKSPACE_DIR: dir,
    GITHUB_APP_ID: '',
    FRONTEND_ORIGIN: 'https://test.example'
  };
  const previous = Object.fromEntries(Object.keys(env).map(key => [key, process.env[key]]));
  Object.assign(process.env, env);
  const server = createApp().listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await rm(dir, { recursive: true, force: true });
  });
  await new Promise(resolve => server.once('listening', resolve));
  function session(email) {
    return jwt.sign({ sub: 'owner', email }, env.JWT_SECRET, { issuer: 'momentgrid', audience: 'momentgrid-app', expiresIn: '5m' });
  }
  function request(cookie, origin = env.FRONTEND_ORIGIN) {
    return fetch('http://127.0.0.1:' + server.address().port + '/api/github/workspace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookie ? 'mg_session=' + cookie : '' },
      body: JSON.stringify({ action: 'overview' })
    });
  }
  assert.equal((await request()).status, 401);
  assert.equal((await request(session('baigtlh3@gmail.com'))).status, 403);
  assert.equal((await request(session(env.GITHUB_WORKSPACE_EMAIL), 'https://bad.example')).status, 403);
  const response = await request(session(env.GITHUB_WORKSPACE_EMAIL));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.configured, false);
  assert.deepEqual(result.accounts, []);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});
