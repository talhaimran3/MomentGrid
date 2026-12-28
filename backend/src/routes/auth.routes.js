import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { google } from 'googleapis';
import prisma from '../config/prisma.js';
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
const STATE_COOKIE_PATH = '/api/auth/google/callback';
const SESSION_SECONDS = 60 * 60 * 24 * 7;

function frontendUrl(path) {
  const origin = new URL(process.env.FRONTEND_ORIGIN || 'http://localhost:5173').origin;
  return new URL(path, origin).toString();
}

function authConfigurationReady() {
  const required = [
    'DATABASE_URL',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'GOOGLE_REDIRECT_URI',
    'GOOGLE_ALLOWED_EMAIL',
    'JWT_SECRET',
    'YOUTUBE_TOKEN_ENCRYPTION_KEY'
  ];

  if (!required.every(key => process.env[key]?.trim())) return false;
  if (process.env.JWT_SECRET.length < 32) return false;

  return Buffer.from(process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY, 'base64').length === 32;
}

function validState(received, expected) {
  if (typeof received !== 'string' || typeof expected !== 'string') return false;

  const receivedBytes = Buffer.from(received);
  const expectedBytes = Buffer.from(expected);

  if (receivedBytes.length !== expectedBytes.length) return false;
  return timingSafeEqual(receivedBytes, expectedBytes);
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
  return res.redirect(303, frontendUrl(`/?authError=${encodeURIComponent(code)}`));
}

router.get('/session', (req, res) => {
  res.set('Cache-Control', 'no-store');

  const token = readCookie(req, SESSION_COOKIE);
  const allowedEmail = process.env.GOOGLE_ALLOWED_EMAIL?.trim().toLowerCase();

  if (!token || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || !allowedEmail) {
    return res.json({
      authenticated: false,
      authConfigured: authConfigurationReady()
    });
  }

  try {
    const session = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: 'momentgrid',
      audience: 'momentgrid-app'
    });

    if (
      session.sub !== 'owner' ||
      typeof session.email !== 'string' ||
      session.email.toLowerCase() !== allowedEmail
    ) {
      return res.json({
        authenticated: false,
        authConfigured: authConfigurationReady()
      });
    }

    return res.json({
      authenticated: true,
      email: session.email,
      authConfigured: authConfigurationReady()
    });
  } catch {
    return res.json({
      authenticated: false,
      authConfigured: authConfigurationReady()
    });
  }
});

router.get('/google', (req, res) => {
  if (!authConfigurationReady()) {
    return res.status(503).json({
      error: 'Google sign-in is not configured. Complete the private backend environment settings.'
    });
  }

  try {
    const oauthClient = getGoogleOAuthClient();
    const state = randomBytes(32).toString('base64url');

    setHttpOnlyCookie(res, STATE_COOKIE, state, {
      path: STATE_COOKIE_PATH,
      maxAge: 10 * 60
    });

    const url = oauthClient.generateAuthUrl({
      access_type: 'offline',
      include_granted_scopes: true,
      prompt: 'consent',
      scope: YOUTUBE_SCOPES,
      state
    });

    return res.redirect(302, url);
  } catch {
    return res.status(503).json({ error: 'Google sign-in is unavailable.' });
  }
});

router.get('/google/callback', async (req, res) => {
  const expectedState = readCookie(req, STATE_COOKIE);
  const receivedState = typeof req.query.state === 'string' ? req.query.state : '';
  clearHttpOnlyCookie(res, STATE_COOKIE, STATE_COOKIE_PATH);

  if (!validState(receivedState, expectedState)) {
    return redirectWithError(res, 'invalid_state');
  }

  if (req.query.error) {
    return redirectWithError(res, 'google_denied');
  }

  if (typeof req.query.code !== 'string' || !authConfigurationReady()) {
    return redirectWithError(res, 'oauth_failed');
  }

  try {
    const oauthClient = getGoogleOAuthClient();
    const { tokens } = await oauthClient.getToken(req.query.code);
    oauthClient.setCredentials(tokens);

    if (!tokens.id_token) {
      return redirectWithError(res, 'identity_missing');
    }

    if (tokens.scope) {
      const grantedScopes = tokens.scope.split(' ');
      const requiredScopes = [
        'https://www.googleapis.com/auth/youtube.readonly',
        'https://www.googleapis.com/auth/youtube.upload'
      ];
      if (!requiredScopes.every(scope => grantedScopes.includes(scope))) {
        return redirectWithError(res, 'insufficient_scopes');
      }
    }

    const ticket = await oauthClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    const identity = ticket.getPayload();
    const email = identity?.email?.trim().toLowerCase();
    const allowedEmail = process.env.GOOGLE_ALLOWED_EMAIL.trim().toLowerCase();

    if (!email || identity.email_verified !== true || email !== allowedEmail) {
      return redirectWithError(res, 'account_not_allowed');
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

    const sessionToken = signSession(email);
    setHttpOnlyCookie(res, SESSION_COOKIE, sessionToken, {
      maxAge: SESSION_SECONDS
    });

    return res.redirect(303, frontendUrl('/connections?auth=connected'));
  } catch {
    return redirectWithError(res, 'oauth_failed');
  }
});

router.post('/logout', (req, res) => {
  const origin = req.get('origin');
  if (origin) {
    const allowedOrigin = new URL(
      process.env.FRONTEND_ORIGIN || 'http://localhost:5173'
    ).origin;

    if (origin !== allowedOrigin) {
      return res.status(403).json({ error: 'Request origin is not allowed.' });
    }
  }

  clearHttpOnlyCookie(res, SESSION_COOKIE);
  return res.json({ success: true });
});

export default router;
