import test from 'node:test';
import assert from 'node:assert/strict';
import { createGitHubSession } from './user-session.js';

const frontendOrigin = 'https://test-space-5173.app.github.dev';
const codespaces = {
  CODESPACES: 'true',
  CODESPACE_NAME: 'test-space',
  GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: 'app.github.dev'
};

function fixture(env) {
  const auth = createGitHubSession({ frontendOrigin, configured: true }, Date.now, env);
  const headers = {
    origin: 'http://localhost:5173',
    'x-forwarded-host': new URL(frontendOrigin).host,
    'x-forwarded-proto': 'https',
    referer: frontendOrigin + '/github-workspace',
    cookie: 'mg_session=test-only-session'
  };
  const req = {
    user: { email: 'test@example.invalid' }, headers,
    get: key => headers[key],
    is: value => value === 'application/json',
    socket: { remoteAddress: '127.0.0.1' }
  };
  const res = {
    set() {}, code: 200, status(code) { this.code = code; return this; },
    json(body) { this.body = body; }
  };
  return { auth, headers, req, res };
}

test('Codespaces fallback rejects spoofed forwarding outside the configured Codespace and on non-loopback connections', async () => {
  for (const env of [{}, { ...codespaces, CODESPACE_NAME: 'other-space' }, codespaces]) {
    const { auth, headers, req, res } = fixture(env);
    await auth.session(req, res);
    headers['x-mg-github-csrf'] = res.body.csrfToken;
    if (env === codespaces) {
      req.socket.remoteAddress = '192.0.2.123';
      headers['x-forwarded-for'] = '127.0.0.1';
    }
    auth.checkPost(req, res, () => assert.fail('Untrusted request allowed'));
    assert.equal(res.code, 403);
    assert.equal(req.githubPostVerified, undefined);
  }
});

test('exact configured origin continues to work without proxy headers', () => {
  const { auth, headers, req, res } = fixture({});
  headers.origin = frontendOrigin;
  delete headers.referer;
  delete headers['x-forwarded-host'];
  delete headers['x-forwarded-proto'];
  let passed = false;
  auth.checkPost(req, res, () => { passed = true; });
  assert.equal(passed, true);
  assert.equal(req.githubPostVerified, true);
});
