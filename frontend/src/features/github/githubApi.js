const baseUrl = import.meta.env.VITE_API_BASE_URL || '';

export async function workspaceRequest(action, data = {}) {
  const response = await fetch(baseUrl + '/api/github/workspace', {
    method: 'POST', credentials: 'include', cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...data, action }),
    signal: AbortSignal.timeout(180000)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'GitHub workspace request failed.');
  return result;
}
