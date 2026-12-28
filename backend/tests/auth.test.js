import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createApp } from '../src/app.js';
import {
  decryptRefreshToken,
  encryptRefreshToken
} from '../src/integrations/youtube/oauth.js';

test('YouTube refresh tokens can be encrypted and decrypted', () => {
  const previousKey = process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY;
  process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY = randomBytes(32).toString('base64');

  try {
    const token = 'test-refresh-token-value';
    const encrypted = encryptRefreshToken(token);

    assert.notEqual(encrypted, token);
    assert.equal(decryptRefreshToken(encrypted), token);
  } finally {
    if (previousKey === undefined) {
      delete process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY;
    } else {
      process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY = previousKey;
    }
  }
});

test('tampered YouTube refresh tokens cannot be decrypted', () => {
  const previousKey = process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY;
  process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY = randomBytes(32).toString('base64');

  try {
    const encrypted = encryptRefreshToken('test-refresh-token-value');
    const parts = encrypted.split('.');
    parts[3] = Buffer.from('tampered').toString('base64url');

    assert.throws(() => decryptRefreshToken(parts.join('.')));
  } finally {
    if (previousKey === undefined) {
      delete process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY;
    } else {
      process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY = previousKey;
    }
  }
});

test('connection diagnostics require an authenticated session', async () => {
  const previousSecret = process.env.JWT_SECRET;
  const previousAllowedEmail = process.env.GOOGLE_ALLOWED_EMAIL;
  process.env.JWT_SECRET = 'test-session-secret-that-is-long-enough';
  process.env.GOOGLE_ALLOWED_EMAIL = 'owner@example.com';

  const server = createApp().listen(0, '127.0.0.1');

  try {
    await new Promise((resolve, reject) => {
      if (server.listening) resolve();
      else {
        server.once('listening', resolve);
        server.once('error', reject);
      }
    });

    const response = await fetch(
      `http://127.0.0.1:${server.address().port}/api/connections`
    );

    assert.equal(response.status, 401);
  } finally {
    await new Promise(resolve => server.close(resolve));

    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }

    if (previousAllowedEmail === undefined) {
      delete process.env.GOOGLE_ALLOWED_EMAIL;
    } else {
      process.env.GOOGLE_ALLOWED_EMAIL = previousAllowedEmail;
    }
  }
});
