const base = (import.meta.env?.VITE_API_BASE_URL || '') + '/api/workspace';
let csrf;
export async function workspaceRequest(path, method = 'GET', body = {}) {
  if (method !== 'GET' && !csrf) await workspaceRequest('/plans');
  const response = await fetch(base + path, {
    credentials: 'include', cache: 'no-store',
    ...(method === 'GET' ? {} : { method, headers: { 'Content-Type': 'application/json', 'X-MomentGrid-Workspace': csrf }, body: JSON.stringify(body) })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Workspace request failed.');
  if (data.csrfToken) csrf = data.csrfToken;
  return data;
}
