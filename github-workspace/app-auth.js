import { createHash } from 'node:crypto';

export class WorkspaceError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export function positiveId(value) {
  const number = Number(value);
  if (!/^[1-9][0-9]*$/.test(String(value)) || !Number.isSafeInteger(number)) {
    throw new WorkspaceError('Invalid GitHub identifier.');
  }
  return number;
}

export function githubApp(env = process.env, fetchRequest = fetch) {
  const clientId = env.GITHUB_APP_CLIENT_ID;
  const clientSecret = env.GITHUB_APP_CLIENT_SECRET;
  const slug = env.GITHUB_APP_SLUG || '';
  let frontendOrigin;
  let redirectUri;
  try {
    frontendOrigin = new URL(env.FRONTEND_ORIGIN || 'http://localhost:5173').origin;
    const callback = new URL(env.GITHUB_APP_REDIRECT_URI || '/api/github/auth/callback', frontendOrigin);
    const localhost = ['localhost', '127.0.0.1', '[::1]'].includes(callback.hostname);
    if ((callback.protocol === 'https:' || (localhost && callback.protocol === 'http:')) &&
        callback.pathname === '/api/github/auth/callback' && !callback.search && !callback.hash &&
        !callback.username && !callback.password) redirectUri = callback.href;
  } catch {
    // Invalid configuration is reported without exposing secrets.
  }
  const configured = Boolean(clientId && clientSecret && frontendOrigin && redirectUri && /^[a-zA-Z0-9-]+$/.test(slug));

  async function jsonRequest(url, options) {
    let response;
    try {
      response = await fetchRequest(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(15000) });
    } catch {
      throw new WorkspaceError('GitHub is unreachable. Try again shortly.', 502);
    }
    return response;
  }

  async function request(path, token, apiVersion = '2022-11-28') {
    const response = await jsonRequest('https://api.github.com' + path, {
      headers: {
        Authorization: 'Bearer ' + token,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': apiVersion
      }
    });
    if (!response.ok) {
      const message = response.status === 401 ? 'GitHub authorization expired. Sign in again.'
        : response.status === 403 ? 'GitHub denied access or the API rate limit was reached.'
        : response.status === 404 ? 'GitHub resource is unavailable or access was revoked.'
        : 'GitHub API returned HTTP ' + response.status + '.';
      throw new WorkspaceError(message, response.status < 500 ? response.status : 502);
    }
    return response.json();
  }

  function requireConfig() {
    if (!configured) throw new WorkspaceError('Configure the GitHub App client ID, secret, slug and callback URL.', 503);
  }

  async function exchange(parameters) {
    requireConfig();
    const response = await jsonRequest('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...parameters }).toString()
    });
    if (response.status >= 500) throw new WorkspaceError('GitHub authorization is temporarily unavailable.', 502);
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.error || typeof result.access_token !== 'string' || !result.access_token ||
        typeof result.refresh_token !== 'string' || !result.refresh_token ||
        !Number.isFinite(Number(result.expires_in)) || Number(result.expires_in) <= 0) {
      throw new WorkspaceError('GitHub did not issue valid expiring user credentials. Sign in again and verify the app settings.', 401);
    }
    return {
      accessToken: result.access_token,
      refreshToken: result.refresh_token,
      expiresAt: Date.now() + Number(result.expires_in) * 1000
    };
  }

  function authorizeUrl(state, verifier) {
    requireConfig();
    const url = new URL('https://github.com/login/oauth/authorize');
    url.search = new URLSearchParams({
      client_id: clientId, redirect_uri: redirectUri, state,
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
      code_challenge_method: 'S256', scope: 'offline_access',
      prompt: 'select_account', allow_signup: 'false'
    }).toString();
    return url.href;
  }

  async function pages(path, token, property) {
    const all = [];
    for (let page = 1; page <= 100; page++) {
      const data = await request(path + '?per_page=100&page=' + page, token);
      const batch = property ? data[property] : data;
      if (!Array.isArray(batch)) throw new WorkspaceError('Unexpected GitHub API response.', 502);
      all.push(...batch);
      if (batch.length < 100) return all;
    }
    throw new WorkspaceError('GitHub listing exceeded the workspace limit.', 502);
  }

  return {
    configured, frontendOrigin, redirectUri,
    installUrl: configured ? 'https://github.com/apps/' + slug + '/installations/new' : null,
    authorizeUrl,
    exchangeCode: (code, verifier) => exchange({ code, code_verifier: verifier, redirect_uri: redirectUri }),
    refresh: refreshToken => exchange({ grant_type: 'refresh_token', refresh_token: refreshToken }),
    revoke: async token => {
      requireConfig();
      const response = await jsonRequest('https://api.github.com/applications/' + encodeURIComponent(clientId) + '/token', {
        method: 'DELETE',
        headers: {
          Authorization: 'Basic ' + Buffer.from(clientId + ':' + clientSecret).toString('base64'),
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'X-GitHub-Api-Version': '2022-11-28'
        },
        body: JSON.stringify({ access_token: token })
      });
      return response.status === 204;
    },
    user: async token => {
      const user = await request('/user', token);
      if (typeof user.login !== 'string' || !user.login) throw new WorkspaceError('GitHub identity unavailable.', 401);
      return { id: positiveId(user.id), login: user.login, avatar: user.avatar_url || null };
    },
    // Both listings use the signed-in user's token, never an installation-wide token.
    installations: async token => {
      const list = await pages('/user/installations', token, 'installations');
      return list.map(item => ({
        id: item.id, login: item.account?.login, type: item.account?.type,
        avatar: item.account?.avatar_url, suspended: Boolean(item.suspended_at),
        selection: item.repository_selection, contents: item.permissions?.contents || 'none'
      }));
    },
    repos: async (id, token) => {
      const list = await pages('/user/installations/' + positiveId(id) + '/repositories', token, 'repositories');
      return list.map(repo => ({
        id: repo.id, fullName: repo.full_name, private: repo.private,
        defaultBranch: repo.default_branch, updatedAt: repo.updated_at,
        archived: repo.archived, installationId: id, url: repo.html_url,
        canRead: repo.permissions?.pull === true || repo.permissions?.push === true || repo.permissions?.admin === true,
        canWrite: repo.permissions?.push === true
      }));
    },
    branches: (fullName, access) => pages('/repos/' + fullName + '/branches', access),
    rateLimit: access => request('/rate_limit', access),
    billingUsageSummary: (username, token, period = {}) => {
      if (typeof username !== 'string' || !/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
        throw new WorkspaceError('A valid GitHub username is required for billing usage.');
      }
      const now = new Date();
      const year = Number.isInteger(period.year) ? period.year : now.getUTCFullYear();
      const month = Number.isInteger(period.month) ? period.month : now.getUTCMonth() + 1;
      if (year < 2008 || year > now.getUTCFullYear() || month < 1 || month > 12) {
        throw new WorkspaceError('Invalid billing period.');
      }
      const query = new URLSearchParams({
        year: String(year),
        month: String(month),
        product: 'codespaces'
      });
      return request(
        '/users/' + encodeURIComponent(username) + '/settings/billing/usage/summary?' + query.toString(),
        token,
        '2026-03-10'
      );
    },
    billingUsageReport: (username, token, period) => {
      if (typeof username !== 'string' || !/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
        throw new WorkspaceError('A valid GitHub username is required for billing usage.');
      }
      const { year, month } = period;
      if (!Number.isInteger(year) || year < 2008 || !Number.isInteger(month) || month < 1 || month > 12) {
        throw new WorkspaceError('Invalid billing period.');
      }
      const query = new URLSearchParams({ year: String(year), month: String(month) });
      return request('/users/' + encodeURIComponent(username) + '/settings/billing/usage?' + query, token, '2026-03-10');
    }
  };
}
