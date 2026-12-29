import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createApp } from '../src/app.js';
import {
  decryptRefreshToken,
  encryptRefreshToken
} from '../src/integrations/youtube/oauth.js';

const authEnvironment = {
  NODE_ENV: 'test',
  FRONTEND_ORIGIN: 'http://127.0.0.1:5173',
  FRONTEND_ALLOWED_ORIGINS: null,
  GOOGLE_CLIENT_ID: 'test-google-client-id',
  GOOGLE_CLIENT_SECRET: 'test-google-client-secret',
  GOOGLE_REDIRECT_URI: 'http://127.0.0.1:5000/api/auth/google/callback',
  JWT_SECRET: 'test-session-secret-that-is-long-enough'
};

async function withServer(environment, callback) {
  const previous = new Map();

  for (const [key, value] of Object.entries(environment)) {
    previous.set(key, process.env[key]);
    if (value === null) delete process.env[key];
    else process.env[key] = value;
  }

  const server = createApp().listen(0, '127.0.0.1');

  try {
    await new Promise((resolve, reject) => {
      if (server.listening) resolve();
      else {
        server.once('listening', resolve);
        server.once('error', reject);
      }
    });

    const baseUrl = 'http://127.0.0.1:' + server.address().port;
    await callback(baseUrl);
  } finally {
    await new Promise(resolve => server.close(resolve));

    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

function responseCookies(response) {
  if (typeof response.headers.getSetCookie === 'function') {
    return response.headers.getSetCookie().join('\n');
  }
  return response.headers.get('set-cookie') || '';
}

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

test('MomentGrid session readiness does not depend on database or YouTube token encryption', async () => {
  await withServer({
    ...authEnvironment,
    DATABASE_URL: null,
    YOUTUBE_TOKEN_ENCRYPTION_KEY: null
  }, async baseUrl => {
    const response = await fetch(baseUrl + '/api/auth/session');
    assert.equal(response.status, 200);

    const result = await response.json();
    assert.equal(result.authenticated, false);
    assert.equal(result.authConfigured, true);
  });
});

test('Google sign-in requests identity scopes only', async () => {
  await withServer({
    ...authEnvironment,
    DATABASE_URL: null,
    YOUTUBE_TOKEN_ENCRYPTION_KEY: null
  }, async baseUrl => {
    const response = await fetch(baseUrl + '/api/auth/google', {
      redirect: 'manual'
    });

    assert.equal(response.status, 302);
    const authorizationUrl = new URL(response.headers.get('location'));
    const scopes = (authorizationUrl.searchParams.get('scope') || '').split(/\s+/).sort();

    assert.deepEqual(scopes, ['email', 'openid', 'profile']);
    const cookies = responseCookies(response);
    assert.match(cookies, /mg_oauth_state=/);
    assert.match(cookies, /mg_oauth_purpose=login/);
  });
});

test('YouTube authorization requires an existing MomentGrid session', async () => {
  await withServer(authEnvironment, async baseUrl => {
    const response = await fetch(baseUrl + '/api/auth/google/youtube', {
      redirect: 'manual'
    });

    assert.equal(response.status, 401);
  });
});

test('logout clears the app session and pending OAuth cookies for the configured origin', async () => {
  await withServer(authEnvironment, async baseUrl => {
    const response = await fetch(baseUrl + '/api/auth/logout', {
      method: 'POST',
      headers: { Origin: authEnvironment.FRONTEND_ORIGIN }
    });

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true });

    const cookies = responseCookies(response);
    assert.match(cookies, /mg_session=/);
    assert.match(cookies, /mg_oauth_state=/);
    assert.match(cookies, /mg_oauth_purpose=/);
    assert.match(cookies, /Max-Age=0/);
    assert.match(cookies, /Path=\//);
  });
});

test('logout accepts every explicitly configured frontend origin', async () => {
  const environment = {
    ...authEnvironment,
    FRONTEND_ALLOWED_ORIGINS: 'http://127.0.0.1:5173,http://localhost:5173'
  };

  await withServer(environment, async baseUrl => {
    const response = await fetch(baseUrl + '/api/auth/logout', {
      method: 'POST',
      headers: { Origin: 'http://localhost:5173' }
    });

    assert.equal(response.status, 200);
    assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    assert.deepEqual(await response.json(), { success: true });
  });
});

test('logout rejects missing and untrusted request origins', async () => {
  await withServer(authEnvironment, async baseUrl => {
    const missingOrigin = await fetch(baseUrl + '/api/auth/logout', {
      method: 'POST'
    });
    assert.equal(missingOrigin.status, 403);

    const foreignOrigin = await fetch(baseUrl + '/api/auth/logout', {
      method: 'POST',
      headers: { Origin: 'https://attacker.example' }
    });
    assert.equal(foreignOrigin.status, 403);
  });
});

test('connection diagnostics require an authenticated session', async () => {
  await withServer({
    ...authEnvironment,
    GOOGLE_ALLOWED_EMAIL: 'owner@example.com'
  }, async baseUrl => {
    const response = await fetch(baseUrl + '/api/connections');
    assert.equal(response.status, 401);
  });
});

test('Analytics consent is optional and preserves the existing publishing scopes', async () => {
  const jwt = (await import('jsonwebtoken')).default;
  await withServer({ ...authEnvironment, DATABASE_URL:'postgresql://local:local@localhost:5432/local', YOUTUBE_TOKEN_ENCRYPTION_KEY: randomBytes(32).toString('base64') }, async baseUrl => {
    const cookie = 'mg_session=' + jwt.sign({ sub:'owner',email:'talhatlh3@gmail.com' },process.env.JWT_SECRET,{issuer:'momentgrid',audience:'momentgrid-app'});
    const scope = 'https://www.googleapis.com/auth/yt-analytics.readonly';
    const standard = await fetch(baseUrl+'/api/auth/google/youtube',{headers:{cookie},redirect:'manual'});
    assert.equal(standard.status,302);
    assert.ok(!new URL(standard.headers.get('location')).searchParams.get('scope').split(' ').includes(scope));
    const analytics = await fetch(baseUrl+'/api/auth/google/youtube?analytics=1',{headers:{cookie},redirect:'manual'});
    assert.equal(analytics.status,302);
    const scopes = new URL(analytics.headers.get('location')).searchParams.get('scope').split(' ');
    assert.ok(scopes.includes(scope));
    assert.ok(scopes.includes('https://www.googleapis.com/auth/youtube.upload'));
    assert.ok(scopes.includes('https://www.googleapis.com/auth/youtube.readonly'));
    assert.match(responseCookies(analytics),/youtube-analytics/);
  });
});
