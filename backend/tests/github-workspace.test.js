import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { githubApp } from '../../github-workspace/app-auth.js';

test('independent GitHub sign-in, account switching, PKCE, refresh, session isolation and logout', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'mg-http-'));
  const env = {
    JWT_SECRET: 'test-only-session-secret-long-enough',
    GITHUB_WORKSPACE_DIR: dir,
    GITHUB_APP_CLIENT_ID: 'test-client',
    GITHUB_APP_CLIENT_SECRET: 'test-secret',
    GITHUB_APP_SLUG: 'test-app',
    GITHUB_APP_REDIRECT_URI: 'https://test-space-5173.app.github.dev/api/github/auth/callback',
    FRONTEND_ORIGIN: 'https://test-space-5173.app.github.dev',
    CODESPACES: 'true',
    CODESPACE_NAME: 'test-space',
    GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: 'app.github.dev'
  };
  const previous = Object.fromEntries(Object.keys(env).map(key => [key, process.env[key]]));
  Object.assign(process.env, env);
  const exchanged = [];
  const refreshed = [];
  const revoked = [];
  const disabledTokens = new Set();
  const identities = {
    'first-access': { id: 11, login: 'first-github' },
    'first-rotated': { id: 11, login: 'first-github' },
    'second-access': { id: 22, login: 'second-github' }
  };
  const reply = (value, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => value });
  const app = githubApp(env, async (url, options) => {
    if (url === 'https://github.com/login/oauth/access_token') {
      const body = new URLSearchParams(options.body);
      assert.equal(body.get('client_secret'), 'test-secret');
      if (body.get('grant_type') === 'refresh_token') {
        refreshed.push(body.get('refresh_token'));
        await new Promise(resolve => setTimeout(resolve, 20));
        return reply({ access_token: 'first-rotated', refresh_token: 'next-refresh', expires_in: 28800 });
      }
      exchanged.push({ code: body.get('code'), verifier: body.get('code_verifier') });
      const first = body.get('code') === 'first-code';
      return reply({ access_token: first ? 'first-access' : 'second-access', refresh_token: first ? 'first-refresh' : 'second-refresh', expires_in: first ? 30 : 28800 });
    }
    if (options.method === 'DELETE') {
      revoked.push(JSON.parse(options.body).access_token);
      return reply({}, 204);
    }
    const token = options.headers.Authorization.slice('Bearer '.length);
    if (disabledTokens.has(token)) return reply({}, 401);
    if (url === 'https://api.github.com/user') return identities[token] ? reply(identities[token]) : reply({}, 401);
    if (url.startsWith('https://api.github.com/user/installations?')) {
      return reply({ installations: [{ id: identities[token].id, account: { login: identities[token].login }, permissions: { contents: 'write' } }] });
    }
    throw new Error('Unexpected mock GitHub request');
  });
  const server = createApp(app).listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await rm(dir, { recursive: true, force: true });
  });
  await new Promise(resolve => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  function outer(email) {
    return 'mg_session=' + jwt.sign({ sub: 'owner', email }, env.JWT_SECRET, {
      issuer: 'momentgrid', audience: 'momentgrid-app', expiresIn: '5m'
    });
  }
  const firstGoogle = outer('talhatlh3@gmail.com');
  const secondGoogle = outer('anistlh@gmail.com');
  function request(path, cookies = [], body, origin = env.FRONTEND_ORIGIN, extraHeaders = {}) {
    return fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      redirect: 'manual',
      headers: { Origin: origin, Cookie: cookies.filter(Boolean).join('; '), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...extraHeaders },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
  }
  function cookie(response, name) {
    return response.headers.getSetCookie().filter(value => value.startsWith(name + '=')).at(-1)?.split(';')[0];
  }
  const session = cookies => request('/api/github/auth/session', cookies);
  const overview = (cookies, identityId) => request('/api/github/workspace', cookies, { action: 'overview', identityId });
  async function startLogin(google) {
    const login = await request('/api/github/auth/login', [google], {});
    assert.equal(login.status, 200);
    const cookies = login.headers.getSetCookie();
    assert.ok(cookies.some(value => value.includes('HttpOnly') && value.includes('Secure') && value.includes('SameSite=Lax') && value.includes('Path=/api/github/auth/callback')));
    const url = new URL((await login.json()).authorizationUrl);
    assert.equal(url.searchParams.get('prompt'), 'select_account');
    assert.equal(url.searchParams.has('client_secret'), false);
    return { state: url.searchParams.get('state'), cookie: cookie(login, 'mg_github_state') };
  }
  async function callback(google, attempt, code, state = attempt.state) {
    return request('/api/github/auth/callback?' + new URLSearchParams({ state, code }), [google, attempt.cookie]);
  }
  assert.equal((await session([])).status, 401);
  assert.equal((await overview([firstGoogle], 11)).status, 401);
  const firstSession = await (await session([firstGoogle])).json();
  const secondSession = await (await session([secondGoogle])).json();
  assert.equal(firstSession.authenticated, false);
  assert.equal(secondSession.authenticated, false);
  assert.equal(firstSession.configured, true);
  assert.equal(firstSession.csrfToken.length, 64);
  assert.notEqual(firstSession.csrfToken, secondSession.csrfToken);
  const forwarded = {
    'x-forwarded-host': 'test-space-5173.app.github.dev',
    'x-forwarded-proto': 'https',
    referer: env.FRONTEND_ORIGIN + '/github-workspace'
  };
  const proxyHeaders = { ...forwarded, 'x-mg-github-csrf': firstSession.csrfToken };
  const proxyLogin = (headers, origin = 'http://localhost:5173') => request('/api/github/auth/login', [firstGoogle], {}, origin, headers);
  assert.equal((await proxyLogin(forwarded)).status, 403);
  assert.equal((await proxyLogin({ ...proxyHeaders, 'x-mg-github-csrf': secondSession.csrfToken })).status, 403);
  assert.equal((await proxyLogin({ ...proxyHeaders, 'x-forwarded-host': 'evil.example' })).status, 403);
  assert.equal((await proxyLogin({ ...proxyHeaders, 'x-forwarded-proto': 'http' })).status, 403);
  assert.equal((await proxyLogin({ ...proxyHeaders, referer: 'https://evil.example/' })).status, 403);
  assert.equal((await proxyLogin({ ...proxyHeaders, 'Content-Type': 'text/plain' })).status, 403);
  assert.equal((await proxyLogin(proxyHeaders, 'https://evil.example')).status, 403);
  assert.equal((await proxyLogin(proxyHeaders)).status, 200);
  assert.equal((await request('/api/github/auth/login', [firstGoogle], {}, 'https://evil.example')).status, 403);

  const mismatch = await startLogin(firstGoogle);
  assert.match((await callback(firstGoogle, mismatch, 'first-code', 'incorrect')).headers.get('location'), /githubAuth=invalid_state/);
  assert.equal(exchanged.length, 0);
  const wrongBrowser = await startLogin(firstGoogle);
  assert.match((await callback(secondGoogle, wrongBrowser, 'first-code')).headers.get('location'), /githubAuth=invalid_state/);
  assert.equal(exchanged.length, 0);

  const attempt = await startLogin(firstGoogle);
  const connected = await callback(firstGoogle, attempt, 'first-code');
  assert.match(connected.headers.get('location'), /githubAuth=connected/);
  const firstCookie = cookie(connected, 'mg_github_session');
  assert.ok(firstCookie);
  assert.ok(connected.headers.getSetCookie().some(value => value.startsWith(firstCookie) && value.includes('Path=/api/github') && value.includes('Secure')));
  assert.equal(exchanged.length, 1);
  assert.ok(exchanged[0].verifier.length >= 43);
  assert.match((await callback(firstGoogle, attempt, 'first-code')).headers.get('location'), /githubAuth=invalid_state/);
  assert.equal(exchanged.length, 1);

  const simultaneous = await Promise.all([session([firstGoogle, firstCookie]), session([firstGoogle, firstCookie])]);
  for (const response of simultaneous) {
    const data = await response.json();
    assert.equal(data.authenticated, true);
    assert.equal(data.identity.login, 'first-github');
    assert.ok(!JSON.stringify(data).includes('first-rotated'));
  }
  assert.deepEqual(refreshed, ['first-refresh']);
  const forwardedOverview = await request('/api/github/workspace', [firstGoogle, firstCookie], { action: 'overview', identityId: 11 }, 'http://localhost:5173', proxyHeaders);
  assert.equal(forwardedOverview.status, 200);
  assert.equal((await request('/api/github/workspace', [firstGoogle, firstCookie], { action: 'overview', identityId: 11 }, 'http://localhost:5173', forwarded)).status, 403);
  const overviewData = await (await overview([firstGoogle, firstCookie], 11)).json();
  assert.equal(overviewData.accounts[0].login, 'first-github');
  assert.ok(!JSON.stringify(overviewData).includes('first-rotated'));
  assert.equal((await overview([firstGoogle, firstCookie], 22)).status, 409);
  // The other approved Google account does not inherit a prior GitHub login in the same browser.
  assert.equal((await (await session([secondGoogle, firstCookie])).json()).authenticated, false);
  assert.equal((await overview([secondGoogle, firstCookie], 11)).status, 401);

  const secondAttempt = await startLogin(secondGoogle);
  const secondConnected = await callback(secondGoogle, secondAttempt, 'second-code');
  const secondCookie = cookie(secondConnected, 'mg_github_session');
  assert.equal((await (await session([secondGoogle, secondCookie])).json()).identity.login, 'second-github');
  assert.equal((await overview([secondGoogle, secondCookie], 22)).status, 200);

  const logout = await request('/api/github/auth/logout', [firstGoogle, firstCookie], {}, 'http://localhost:5173', proxyHeaders);
  assert.deepEqual(await logout.json(), { success: true, revoked: true });
  assert.deepEqual(revoked, ['first-rotated']);
  assert.ok(logout.headers.getSetCookie().every(value => !value.startsWith('mg_session=')));
  assert.equal((await overview([firstGoogle, firstCookie], 11)).status, 401);
  assert.equal((await (await request('/api/auth/session', [firstGoogle])).json()).authenticated, true);
  assert.equal((await overview([secondGoogle, secondCookie], 22)).status, 200);

  disabledTokens.add('second-access');
  assert.equal((await overview([secondGoogle, secondCookie], 22)).status, 401);
  assert.equal((await (await session([secondGoogle, secondCookie])).json()).authenticated, false);
});
