import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { google } from 'googleapis';
import prisma from '../config/prisma.js';
import { isAllowedEmail } from '../config/allowedEmails.js';
import { requireAuth } from '../middleware/require-auth.js';
import { getAllowedFrontendOrigins } from '../config/frontendOrigins.js';
import {
  YOUTUBE_SCOPES,
  encryptRefreshToken,
  decryptRefreshToken,
  getGoogleOAuthClient
} from '../integrations/youtube/oauth.js';
import {
  clearHttpOnlyCookie,
  readCookie,
  setHttpOnlyCookie
} from '../utils/cookies.js';

const router = Router();
const SESSION_COOKIE = 'mg_session';
const STATE_COOKIE = 'mg_oauth_state';
const PURPOSE_COOKIE = 'mg_oauth_purpose';
const STATE_COOKIE_PATH = '/api/auth/google/callback';
const SESSION_SECONDS = 60 * 60 * 24 * 7;
const ANALYTICS_SCOPE = 'https://www.googleapis.com/auth/yt-analytics.readonly';
const GOOGLE_IDENTITY_SCOPES = ['openid', 'email', 'profile'];

function frontendUrl(path) {
  const origin = new URL(process.env.FRONTEND_ORIGIN || 'http://localhost:5173').origin;
  return new URL(path, origin).toString();
}

function authConfigurationReady() {
  const required = [
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'GOOGLE_REDIRECT_URI',
    'JWT_SECRET'
  ];

  return required.every(key => process.env[key]?.trim()) &&
    process.env.JWT_SECRET.length >= 32;
}

function youtubeConfigurationReady() {
  if (!authConfigurationReady() || !process.env.DATABASE_URL?.trim()) return false;
  return Buffer.from(process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY || '', 'base64').length === 32;
}

function validState(received, expected) {
  if (typeof received !== 'string' || typeof expected !== 'string') return false;

  const receivedBytes = Buffer.from(received);
  const expectedBytes = Buffer.from(expected);

  if (receivedBytes.length !== expectedBytes.length) return false;
  return timingSafeEqual(receivedBytes, expectedBytes);
}

function sessionEmail(req) {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) return null;

  try {
    const session = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: 'momentgrid',
      audience: 'momentgrid-app'
    });

    if (
      session.sub !== 'owner' ||
      typeof session.email !== 'string' ||
      !isAllowedEmail(session.email)
    ) {
      return null;
    }

    return session.email.trim().toLowerCase();
  } catch {
    return null;
  }
}

function signSession(email) {
  return jwt.sign(
    { email },
    process.env.JWT_SECRET,
    {
      subject: 'owner',
      expiresIn: SESSION_SECONDS,
      issuer: 'momentgrid',
      audience: 'momentgrid-app'
    }
  );
}

function redirectWithError(res, code) {
  return res.redirect(303, frontendUrl('/?authError=' + encodeURIComponent(code)));
}

function setOAuthCookies(res, purpose) {
  const state = randomBytes(32).toString('base64url');
  setHttpOnlyCookie(res, STATE_COOKIE, state, {
    path: STATE_COOKIE_PATH,
    maxAge: 10 * 60
  });
  setHttpOnlyCookie(res, PURPOSE_COOKIE, purpose, {
    path: STATE_COOKIE_PATH,
    maxAge: 10 * 60
  });
  return state;
}

function clearOAuthCookies(res) {
  clearHttpOnlyCookie(res, STATE_COOKIE, STATE_COOKIE_PATH);
  clearHttpOnlyCookie(res, PURPOSE_COOKIE, STATE_COOKIE_PATH);
}

router.get('/session', (req, res) => {
  res.set('Cache-Control', 'no-store');

  const token = readCookie(req, SESSION_COOKIE);
  const authConfigured = authConfigurationReady();

  if (!token || !authConfigured) {
    if (token) clearHttpOnlyCookie(res, SESSION_COOKIE);
    return res.json({ authenticated: false, authConfigured });
  }

  const email = sessionEmail(req);
  if (!email) {
    clearHttpOnlyCookie(res, SESSION_COOKIE);
    return res.json({ authenticated: false, authConfigured });
  }

  return res.json({
    authenticated: true,
    email,
    authConfigured
  });
});

// MomentGrid sign-in uses Google identity only. YouTube permissions are requested separately.
router.get('/google', (req, res) => {
  if (!authConfigurationReady()) {
    return res.status(503).json({
      error: 'Google sign-in is not configured. Complete the private backend environment settings.'
    });
  }

  try {
    const oauthClient = getGoogleOAuthClient();
    const state = setOAuthCookies(res, 'login');
    const url = oauthClient.generateAuthUrl({
      scope: GOOGLE_IDENTITY_SCOPES,
      prompt: 'select_account',
      state
    });
    return res.redirect(302, url);
  } catch {
    return res.status(503).json({ error: 'Google sign-in is unavailable.' });
  }
});

// YouTube channel authorization requires an existing MomentGrid session.
router.get('/google/youtube', requireAuth, (req, res) => {
  if (!youtubeConfigurationReady()) {
    return res.status(503).json({
      error: 'YouTube connection is not configured. Check the database and YouTube token encryption settings.'
    });
  }

  try {
    const oauthClient = getGoogleOAuthClient();
    const analytics = req.query.analytics === '1';
    const state = setOAuthCookies(res, analytics ? 'youtube-analytics' : 'youtube');
    const url = oauthClient.generateAuthUrl({
      access_type: 'offline',
      include_granted_scopes: true,
      prompt: 'consent',
      scope: analytics ? [...YOUTUBE_SCOPES, ANALYTICS_SCOPE] : YOUTUBE_SCOPES,
      state
    });
    return res.redirect(302, url);
  } catch {
    return res.status(503).json({ error: 'YouTube connection is unavailable.' });
  }
});

router.get('/google/callback', async (req, res) => {
  const expectedState = readCookie(req, STATE_COOKIE);
  const purpose = readCookie(req, PURPOSE_COOKIE);
  const receivedState = typeof req.query.state === 'string' ? req.query.state : '';
  clearOAuthCookies(res);

  if (!validState(receivedState, expectedState) || !['login', 'youtube', 'youtube-analytics'].includes(purpose)) {
    return redirectWithError(res, 'invalid_state');
  }

  if (req.query.error) {
    return redirectWithError(res, 'google_denied');
  }

  if (typeof req.query.code !== 'string') {
    return redirectWithError(res, 'oauth_failed');
  }

  if (purpose !== 'login' && !sessionEmail(req)) {
    return redirectWithError(res, 'session_expired');
  }

  if (purpose === 'login' && !authConfigurationReady()) {
    return redirectWithError(res, 'oauth_failed');
  }

  if (purpose !== 'login' && !youtubeConfigurationReady()) {
    return redirectWithError(res, 'oauth_failed');
  }

  try {
    const oauthClient = getGoogleOAuthClient();
    const { tokens } = await oauthClient.getToken(req.query.code);
    oauthClient.setCredentials(tokens);

    if (!tokens.id_token) {
      return redirectWithError(res, 'identity_missing');
    }

    const ticket = await oauthClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    const identity = ticket.getPayload();
    const email = identity?.email?.trim().toLowerCase();

    if (!email || identity.email_verified !== true || !isAllowedEmail(email)) {
      return redirectWithError(res, 'account_not_allowed');
    }

    if (purpose === 'login') {
      const sessionToken = signSession(email);
      setHttpOnlyCookie(res, SESSION_COOKIE, sessionToken, {
        maxAge: SESSION_SECONDS
      });
      return res.redirect(303, frontendUrl('/login?auth=connected'));
    }

    const analytics = purpose === 'youtube-analytics';
    if (analytics && !tokens.scope) return redirectWithError(res, 'insufficient_scopes');
    if (tokens.scope) {
      const grantedScopes = tokens.scope.split(/\s+/);
      const requiredScopes = [
        'https://www.googleapis.com/auth/youtube.readonly',
        'https://www.googleapis.com/auth/youtube.upload'
      ];
      if (analytics) requiredScopes.push(ANALYTICS_SCOPE);
      if (!requiredScopes.every(scope => grantedScopes.includes(scope))) {
        return redirectWithError(res, 'insufficient_scopes');
      }
    }

    const youtube = google.youtube({
      version: 'v3',
      auth: oauthClient
    });
    const channelResponse = await youtube.channels.list({
      part: ['id', 'snippet'],
      mine: true,
      maxResults: 1
    });
    const channel = channelResponse.data.items?.[0];

    if (!channel?.id) {
      return redirectWithError(res, 'youtube_channel_missing');
    }

    const existing = await prisma.youtubeConnection.findUnique({
      where: { id: 'owner' }
    });

    if (analytics && (!existing || existing.channelId !== channel.id || existing.googleEmail.toLowerCase() !== email)) {
      return redirectWithError(res, 'analytics_channel_mismatch');
    }
    if (analytics && !tokens.refresh_token) return redirectWithError(res, 'refresh_token_missing');
    let refreshToken = tokens.refresh_token;
    if (!refreshToken && existing?.googleEmail.toLowerCase() === email) {
      refreshToken = decryptRefreshToken(existing.encryptedRefreshToken);
    }

    if (!refreshToken) {
      return redirectWithError(res, 'refresh_token_missing');
    }

    const encryptedRefreshToken = encryptRefreshToken(refreshToken);
    const scopes = tokens.scope || YOUTUBE_SCOPES.join(' ');

    await prisma.youtubeConnection.upsert({
      where: { id: 'owner' },
      create: {
        id: 'owner',
        googleEmail: email,
        channelId: channel.id,
        channelTitle: channel.snippet?.title || 'YouTube channel',
        encryptedRefreshToken,
        scopes
      },
      update: {
        googleEmail: email,
        channelId: channel.id,
        channelTitle: channel.snippet?.title || 'YouTube channel',
        encryptedRefreshToken,
        scopes,
        connectedAt: new Date()
      }
    });

    return res.redirect(303, frontendUrl(analytics ? '/analytics?youtube=connected' : '/connections?youtube=connected'));
  } catch {
    return redirectWithError(res, 'oauth_failed');
  }
});

router.post('/logout', (req, res) => {
  const allowedOrigins = getAllowedFrontendOrigins();
  const origin = req.get('origin');

  if (!allowedOrigins.includes(origin)) {
    return res.status(403).json({ error: 'Request origin is not allowed.' });
  }

  res.set('Cache-Control', 'no-store');
  clearHttpOnlyCookie(res, SESSION_COOKIE);
  clearOAuthCookies(res);
  return res.json({ success: true });
});

export default router;
