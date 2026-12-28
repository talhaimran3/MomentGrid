// Run from backend/: node scripts/check-oauth-cookie.js
// Read-only OAuth configuration diagnostic. Does not start Google sign-in.
import 'dotenv/config';

const frontend = process.env.FRONTEND_ORIGIN;
const redirect = process.env.GOOGLE_REDIRECT_URI;
const apiBase = process.env.VITE_API_BASE_URL;

function parseUrl(value, label) {
  if (!value) {
    console.log(`${label}: MISSING`);
    return null;
  }
  try {
    const url = new URL(value);
    console.log(`${label}: ${url.origin}${url.pathname}`);
    return url;
  } catch {
    console.log(`${label}: INVALID URL`);
    return null;
  }
}

const front = parseUrl(frontend, 'FRONTEND_ORIGIN');
const callback = parseUrl(redirect, 'GOOGLE_REDIRECT_URI');

if (front && callback) {
  const sameHost = front.hostname === callback.hostname;
  console.log(`Frontend and callback hostname match: ${sameHost ? 'YES' : 'NO'}`);
  console.log(`Callback path correct: ${callback.pathname === '/api/auth/google/callback' ? 'YES' : 'NO'}`);
}

console.log('State cookie path: /api/auth/google/callback');
console.log('State cookie host: hostname serving the initial /api/auth/google response');
console.log('State cookie Domain attribute: absent (host-only)');
console.log(`Secure cookie in current NODE_ENV: ${process.env.NODE_ENV === 'production' ? 'YES' : 'NO'}`);
console.log('Vite proxy target (repository): http://localhost:5000');

if (apiBase) {
  const api = parseUrl(apiBase, 'VITE_API_BASE_URL (backend environment only)');
  if (front && api && api.hostname !== front.hostname) {
    console.log('WARNING: A direct cross-hostname /api/auth/google URL may prevent the state cookie reaching the callback.');
  }
}

console.log('\nBrowser verification (no secrets):');
console.log('1. Start a fresh OAuth attempt with Network > Preserve log enabled.');
console.log('2. Inspect /api/auth/google RESPONSE: note Request URL hostname and Set-Cookie mg_oauth_state.');
console.log('3. Inspect /api/auth/google/callback REQUEST: check whether Cookie includes mg_oauth_state.');
console.log('4. Compare hostnames only; never share cookie values, OAuth state or authorization codes.');
