const baseUrl = import.meta.env.VITE_API_BASE_URL || '';

async function request(path, options = {}) {
  const response = await fetch(baseUrl + path, {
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

const signInDestinationKey = 'momentgrid.google.destination';

export function startGoogleSignIn(destination = 'home') {
  try {
    sessionStorage.setItem(
      signInDestinationKey,
      destination === 'connections' ? 'connections' : 'home'
    );
  } catch {
    // Sign-in still works when browser session storage is unavailable.
  }

  window.location.assign(baseUrl + '/api/auth/google');
}

export function finishGoogleSignIn() {
  const query = new URLSearchParams(window.location.search);
  if (
    window.location.pathname !== '/login' ||
    query.get('auth') !== 'connected'
  ) {
    return '';
  }

  let destination = 'home';
  try {
    destination = sessionStorage.getItem(signInDestinationKey) || 'home';
    sessionStorage.removeItem(signInDestinationKey);
  } catch {
    // Default to the public homepage.
  }

  return destination === 'connections' ? '/connections' : '/';
}

export function startYoutubeConnect() {
  window.location.assign(baseUrl + '/api/auth/google/youtube');
}

export function logout() {
  return request('/api/auth/logout', { method: 'POST' });
}

export function getYoutubeConnection() {
  return request('/api/youtube/connection');
}

export function getYoutubeUploadCount() {
  return request('/api/youtube/upload-count');
}

export function disconnectYoutube() {
  return request('/api/youtube/disconnect', { method: 'POST' });
}

export function startYoutubeAnalytics() {
  window.location.assign(baseUrl + '/api/auth/google/youtube?analytics=1');
}
