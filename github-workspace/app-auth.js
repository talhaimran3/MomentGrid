import { createPrivateKey, sign } from 'node:crypto';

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

export function appJwt(appId, privateKey, now = Math.floor(Date.now() / 1000)) {
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ iat: now - 60, exp: now + 540, iss: String(appId) })).toString('base64url');
  const message = header + '.' + payload;
  return message + '.' + sign('RSA-SHA256', Buffer.from(message), createPrivateKey(privateKey)).toString('base64url');
}

export function githubApp(env = process.env, fetchRequest = fetch) {
  const appId = env.GITHUB_APP_ID;
  const encodedKey = env.GITHUB_APP_PRIVATE_KEY_BASE64;
  const slug = env.GITHUB_APP_SLUG || '';
  const configured = Boolean(appId && encodedKey && /^[a-zA-Z0-9-]+$/.test(slug));

  async function request(path, token, method = 'GET', body) {
    let response;
    try {
      response = await fetchRequest('https://api.github.com' + path, {
        method,
        headers: {
          Authorization: 'Bearer ' + token,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'Content-Type': 'application/json'
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        redirect: 'error', signal: AbortSignal.timeout(15000)
      });
    } catch {
      throw new WorkspaceError('GitHub API is unreachable.', 502);
    }
    if (!response.ok) {
      const message = response.status === 401 ? 'GitHub authentication failed. Check the app key or installation.'
        : response.status === 403 ? 'GitHub denied access or rate limit was reached.'
        : response.status === 404 ? 'GitHub resource is unavailable or access was revoked.'
        : 'GitHub API returned HTTP ' + response.status + '.';
      throw new WorkspaceError(message, response.status < 500 ? response.status : 502);
    }
    return response.json();
  }

  function jwt() {
    if (!configured) throw new WorkspaceError('Configure the GitHub App in the backend environment.', 503);
    try {
      return appJwt(positiveId(appId), Buffer.from(encodedKey, 'base64'));
    } catch {
      throw new WorkspaceError('GitHub App signing configuration is invalid.', 503);
    }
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

  async function installations() {
    const data = await pages('/app/installations', jwt());
    return data.map(item => ({
      id: item.id, login: item.account?.login, type: item.account?.type,
      avatar: item.account?.avatar_url, suspended: Boolean(item.suspended_at),
      selection: item.repository_selection, contents: item.permissions?.contents || 'none'
    }));
  }

  async function token(installationId, repoId, write = false) {
    const body = { permissions: { metadata: 'read' } };
    if (repoId !== undefined) {
      body.repository_ids = [positiveId(repoId)];
      body.permissions.contents = write ? 'write' : 'read';
    }
    const result = await request('/app/installations/' + positiveId(installationId) + '/access_tokens', jwt(), 'POST', body);
    if (!result.token) throw new WorkspaceError('GitHub did not issue an installation token.', 502);
    return result.token;
  }

  return {
    configured, installUrl: configured ? 'https://github.com/apps/' + slug + '/installations/new' : null,
    installations, token,
    repos: async id => {
      const list = await pages('/installation/repositories', await token(id), 'repositories');
      return list.map(repo => ({
        id: repo.id, fullName: repo.full_name, private: repo.private,
        defaultBranch: repo.default_branch, updatedAt: repo.updated_at,
        archived: repo.archived, installationId: id, url: repo.html_url
      }));
    },
    repository: (id, access) => request('/repositories/' + positiveId(id), access),
    branches: (fullName, access) => pages('/repos/' + fullName + '/branches', access),
    rateLimit: access => request('/rate_limit', access)
  };
}
