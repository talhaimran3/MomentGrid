const baseUrl = import.meta.env.VITE_API_BASE_URL || '';

export async function getConnections() {
  const response = await fetch(`${baseUrl}/api/connections`, {
    cache: 'no-store',
    credentials: 'include',
    signal: AbortSignal.timeout(12000)
  });

  if (response.status === 401) {
    throw new Error('Your session expired. Please sign in again.');
  }
  if (!response.ok) throw new Error('Service status could not be retrieved.');
  return response.json();
}
