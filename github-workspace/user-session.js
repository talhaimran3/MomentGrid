import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { WorkspaceError } from './app-auth.js';

const SESSION_COOKIE = 'mg_github_session';
const STATE_COOKIE = 'mg_github_state';
const SESSION_PATH = '/api/github';
const CALLBACK_PATH = '/api/github/auth/callback';
const SESSION_SECONDS = 12 * 60 * 60;
const STATE_SECONDS = 10 * 60;
const MAX_SESSIONS = 1000;

function randomToken() {
  return randomBytes(32).toString('base64url');
}

function hash(value) {
  return createHash('sha256').update(value).digest('hex');
}

function readCookie(req, name) {
  for (const item of (req.headers.cookie || '').split(';')) {
    const index = item.indexOf('=');
    if (index < 0 || item.slice(0, index).trim() !== name) continue;
    try { return decodeURIComponent(item.slice(index + 1).trim()); }
    catch { return null; }
  }
  return null;
}

// This module is separate from Google identity. The outer session hash only
// prevents a new MomentGrid login in a shared browser inheriting GitHub access.
function browserSession(req) {
  const outerCookie = readCookie(req, 'mg_session');
  return req.user && outerCookie ? hash(outerCookie) : null;
}

export function createGitHubSession(app, now = Date.now, env = process.env) {
  // Only enable the exception for this Codespace's configured frontend.
  const codespaceOrigin = env.CODESPACES === 'true' && env.CODESPACE_NAME &&
    env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
    ? 'https://' + env.CODESPACE_NAME + '-5173.' + env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
    : null;
  const csrfSecret = randomBytes(32);

  function csrfToken(req) {
    const browser = browserSession(req);
    return browser ? createHmac('sha256', csrfSecret).update(browser).digest('hex') : null;
  }

  function validCsrf(req) {
    const expected = csrfToken(req);
    const received = req.get('x-mg-github-csrf');
    if (!expected || typeof received !== 'string' || received.length !== expected.length) return false;
    const bytes = Buffer.from(received);
    const expectedBytes = Buffer.from(expected);
    return bytes.length === expectedBytes.length && timingSafeEqual(bytes, expectedBytes);
  }

  function codespaceRequest(req) {
    if (!codespaceOrigin || app.frontendOrigin !== codespaceOrigin ||
        req.get('origin') !== 'http://localhost:5173') return false;
    const remote = req.socket?.remoteAddress;
    if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remote)) return false;
    if (req.get('x-forwarded-host') !== new URL(codespaceOrigin).host ||
        req.get('x-forwarded-proto') !== 'https') return false;
    try {
      return new URL(req.get('referer')).origin === codespaceOrigin && validCsrf(req);
    } catch {
      return false;
    }
  }
  const pending = new Map();
  const sessions = new Map();
  const secure = app.redirectUri?.startsWith('https:') || false;

  function cookie(res, name, value, path, seconds) {
    res.append('Set-Cookie', name + '=' + encodeURIComponent(value) +
      '; Path=' + path + '; HttpOnly; SameSite=Lax; Max-Age=' + seconds + (secure ? '; Secure' : ''));
  }

  function prune(map) {
    for (const [key, value] of map) {
      if (value.deadline <= now()) map.delete(key);
    }
  }

  function lookup(req) {
    prune(sessions);
    const id = readCookie(req, SESSION_COOKIE);
    if (!id) return null;
    const session = sessions.get(hash(id));
    if (!session || session.browser !== browserSession(req)) return null;
    return session;
  }

  function clearSession(req, res) {
    const session = lookup(req);
    if (session) sessions.delete(hash(readCookie(req, SESSION_COOKIE)));
    cookie(res, SESSION_COOKIE, '', SESSION_PATH, 0);
    return session;
  }

  async function revoke(session) {
    if (!session) return true;
    try {
      if (session.refreshing) await session.refreshing;
      return await app.revoke(session.accessToken);
    } catch {
      return false;
    }
  }

  async function authenticated(req) {
    const session = lookup(req);
    if (!session) throw new WorkspaceError('Sign in to GitHub to open the workspace.', 401);
    if (session.expiresAt <= now() + 120000) {
      if (!session.refreshing) {
        session.refreshing = (async () => {
          try { Object.assign(session, await app.refresh(session.refreshToken)); }
          finally { session.refreshing = null; }
        })();
      }
      await session.refreshing;
    }
    const identity = await app.user(session.accessToken);
    if (identity.id !== session.identity.id || lookup(req) !== session) {
      throw new WorkspaceError('GitHub session changed. Sign in again.', 401);
    }
    session.identity = identity;
    return { identity, accessToken: session.accessToken };
  }

  function noStore(res) {
    res.set('Cache-Control', 'no-store');
    res.set('Referrer-Policy', 'no-referrer');
  }

  function checkPost(req, res, next) {
    noStore(res);
    const allowedOrigin = Boolean(app.frontendOrigin) && (req.get('origin') === app.frontendOrigin || codespaceRequest(req));
    if (!allowedOrigin || !req.is('application/json')) {
      return res.status(403).json({ error: 'Origin or content type is not allowed.' });
    }
    req.githubPostVerified = true;
    next();
  }

  function redirect(res, result) {
    const url = new URL('/github-workspace', app.frontendOrigin);
    url.searchParams.set('githubAuth', result);
    return res.redirect(303, url.href);
  }

  function login(req, res) {
    if (!app.configured) return res.status(503).json({ error: 'GitHub sign-in is not configured.' });
    const browser = browserSession(req);
    if (!browser) return res.status(401).json({ error: 'Sign in to MomentGrid first.' });
    prune(pending);
    if (pending.size >= MAX_SESSIONS) return res.status(429).json({ error: 'Too many pending sign-ins. Try again shortly.' });
    // One active authorization attempt per outer browser session.
    for (const [key, value] of pending) {
      if (value.browser === browser) pending.delete(key);
    }
    const state = randomToken();
    const verifier = randomToken();
    pending.set(state, { browser, verifier, deadline: now() + STATE_SECONDS * 1000 });
    cookie(res, STATE_COOKIE, state, CALLBACK_PATH, STATE_SECONDS);
    return res.json({ authorizationUrl: app.authorizeUrl(state, verifier) });
  }

  async function callback(req, res) {
    noStore(res);
    if (!app.configured) return res.status(503).json({ error: 'GitHub sign-in is not configured.' });
    prune(pending);
    const state = readCookie(req, STATE_COOKIE);
    const attempt = state ? pending.get(state) : null;
    cookie(res, STATE_COOKIE, '', CALLBACK_PATH, 0);
    if (!attempt || attempt.consumed || req.query.state !== state || attempt.browser !== browserSession(req)) {
      if (attempt && !attempt.consumed) pending.delete(state);
      return redirect(res, 'invalid_state');
    }
    // A consumed callback cannot be replayed. Retain the marker while exchanging
    // so sign-out or a newer sign-in attempt can cancel this in-flight callback.
    attempt.consumed = true;
    if (req.query.error) {
      pending.delete(state);
      return redirect(res, 'cancelled');
    }
    if (typeof req.query.code !== 'string' || !req.query.code || req.query.code.length > 500) {
      pending.delete(state);
      return redirect(res, 'failed');
    }
    prune(sessions);
    if (sessions.size >= MAX_SESSIONS) {
      pending.delete(state);
      return redirect(res, 'busy');
    }
    let credentials;
    try {
      credentials = await app.exchangeCode(req.query.code, attempt.verifier);
      const identity = await app.user(credentials.accessToken);
      if (pending.get(state) !== attempt || attempt.deadline <= now()) {
        await revoke(credentials);
        return redirect(res, 'invalid_state');
      }
      pending.delete(state);
      const oldSession = clearSession(req, res);
      const id = randomToken();
      sessions.set(hash(id), { ...credentials, identity, browser: attempt.browser, deadline: now() + SESSION_SECONDS * 1000 });
      cookie(res, SESSION_COOKIE, id, SESSION_PATH, SESSION_SECONDS);
      if (oldSession?.accessToken !== credentials.accessToken) await revoke(oldSession);
      return redirect(res, 'connected');
    } catch {
      pending.delete(state);
      if (credentials) await revoke(credentials);
      return redirect(res, 'failed');
    }
  }

  async function session(req, res) {
    noStore(res);
    if (!app.configured || !lookup(req)) {
      return res.json({ authenticated: false, configured: app.configured, csrfToken: csrfToken(req) });
    }
    try {
      const { identity } = await authenticated(req);
      return res.json({ authenticated: true, configured: true, identity, csrfToken: csrfToken(req) });
    } catch (error) {
      if (error.status === 401) {
        clearSession(req, res);
        return res.json({ authenticated: false, configured: true, csrfToken: csrfToken(req) });
      }
      return res.status(502).json({ error: 'GitHub sign-in could not be verified. Try again.' });
    }
  }

  async function requireSession(req, res, next) {
    noStore(res);
    if (!app.configured) return res.status(503).json({ error: 'GitHub sign-in is not configured.' });
    try {
      req.github = await authenticated(req);
    } catch (error) {
      if (error.status === 401) {
        clearSession(req, res);
        return res.status(401).json({ error: 'Sign in to GitHub again.' });
      }
      return res.status(502).json({ error: 'GitHub sign-in could not be verified. Try again.' });
    }
    next();
  }

  async function logout(req, res) {
    const oldSession = clearSession(req, res);
    const browser = browserSession(req);
    for (const [key, attempt] of pending) {
      if (attempt.browser === browser) pending.delete(key);
    }
    cookie(res, STATE_COOKIE, '', CALLBACK_PATH, 0);
    const revoked = await revoke(oldSession);
    return res.json({ success: true, revoked });
  }

  return { login, callback, session, requireSession, logout, checkPost };
}
