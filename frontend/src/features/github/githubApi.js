const baseUrl = import.meta.env.VITE_API_BASE_URL || '';
let csrfToken = null;

async function request(path, options = {}) {
  const response = await fetch(baseUrl + '/api/github' + path, {
    credentials: 'include', cache: 'no-store',
    signal: AbortSignal.timeout(180000),
    ...options
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.error || 'GitHub workspace request failed.');
    error.status = response.status;
    error.code = result.code;
    throw error;
  }
  return result;
}

async function post(path, body = {}) {
  if (!csrfToken) await githubSession();
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-MG-GitHub-CSRF': csrfToken || '' },
    body: JSON.stringify(body)
  });
}

export async function githubSession() {
  const result = await request('/auth/session');
  csrfToken = result.csrfToken || null;
  return result;
}

export function githubLogin() {
  return post('/auth/login');
}

export function githubLogout() {
  return post('/auth/logout');
}

export function workspaceRequest(action, data = {}) {
  return post('/workspace', { ...data, action });
}
