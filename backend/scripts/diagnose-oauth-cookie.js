
import 'dotenv/config';

const BACKEND_URL = process.env.OAUTH_DIAG_BACKEND_URL || 'http://localhost:5000';
const FRONTEND_URL = process.env.OAUTH_DIAG_FRONTEND_URL || 'http://localhost:5173';

function log(label, value) {
  console.log(`${label}: ${value}`);
}

function getCookieAttributes(header, cookieName) {
  const cookies = typeof header.getSetCookie === 'function'
    ? header.getSetCookie()
    : [header.get('set-cookie') || ''];

  const cookie = cookies.find(item =>
    item.trim().startsWith(`${cookieName}=`)
  );

  if (!cookie) {
    return null;
  }

  // Never print or return the cookie value.
  const parts = cookie.split(';').slice(1);
  const attributes = {};

  for (const part of parts) {
    const [rawKey, ...rawValue] = part.trim().split('=');
    attributes[rawKey.toLowerCase()] = rawValue.join('=') || true;
  }

  return attributes;
}

async function testEndpoint(label, baseUrl) {
  console.log(`\n========== ${label} ==========`);

  try {
    const url = new URL('/api/auth/google', baseUrl);

    const response = await fetch(url, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(10000)
    });

    log('HTTP status', response.status);
    log('Redirect received', response.status >= 300 && response.status < 400);

    const location = response.headers.get('location');

    if (location) {
      try {
        const redirectUrl = new URL(location);
        log('Redirect hostname', redirectUrl.hostname);
        log('Redirect path', redirectUrl.pathname);
        log('OAuth state parameter present', redirectUrl.searchParams.has('state'));
      } catch {
        log('Redirect location', 'Present but not a valid URL');
      }
    } else {
      log('Redirect location', 'Missing');
    }

    const attributes = getCookieAttributes(
      response.headers,
      'mg_oauth_state'
    );

    log('State cookie received', Boolean(attributes));

    if (attributes) {
      log('Cookie path', attributes.path || 'Missing');
      log('HttpOnly', Boolean(attributes.httponly));
      log('SameSite', attributes.samesite || 'Missing');
      log('Secure', Boolean(attributes.secure));
      log('Max-Age', attributes['max-age'] || 'Missing');
    }

    if (response.status === 302 && attributes) {
      log('Result', 'PASS');
    } else {
      log('Result', 'CHECK REQUIRED');
    }

  } catch (error) {
    log('Result', 'FAILED');
    log('Error type', error.name);
    log('Error message', error.message);
  }
}

console.log('MomentGrid OAuth cookie diagnostic');
console.log('Cookie values and credentials will not be printed.');

await testEndpoint('DIRECT BACKEND', BACKEND_URL);
await testEndpoint('FRONTEND VITE PROXY', FRONTEND_URL);

console.log('\n========== DIAGNOSTIC COMPLETE ==========');
