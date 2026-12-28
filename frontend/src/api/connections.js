const baseUrl = import.meta.env.VITE_API_BASE_URL || '';

export async function getConnections() {
  const response = await fetch(`${baseUrl}/api/connections`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(12000)
  });
  if (response.status === 403) {
    throw new Error('Detailed checks require private development mode until application authentication is implemented.');
  }
  if (!response.ok) throw new Error('Service status could not be retrieved.');
  return response.json();
}
