const baseUrl = import.meta.env.VITE_API_BASE_URL || '';

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    credentials: 'include',
    cache: 'no-store',
    ...options
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.error || 'The request could not be completed.');
  }

  return result;
}

export function getSession() {
  return request('/api/auth/session');
}

export function startGoogleSignIn() {
  window.location.assign(`${baseUrl}/api/auth/google`);
}

export function logout() {
  return request('/api/auth/logout', { method: 'POST' });
}

export function getYoutubeConnection() {
  return request('/api/youtube/connection');
}

export function disconnectYoutube() {
  return request('/api/youtube/disconnect', { method: 'POST' });
}
