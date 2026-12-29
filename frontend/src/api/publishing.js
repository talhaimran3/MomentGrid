const base = (import.meta.env.VITE_API_BASE_URL || '') + '/api/publishing';
let csrfToken;
async function request(path, body) {
  const response = await fetch(base + path, {
    credentials: 'include', cache: 'no-store',
    ...(body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-MomentGrid-Publishing': csrfToken }, body: JSON.stringify(body) })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Publishing request failed (' + response.status + ').');
  return data;
}
export async function getPublishing() {
  const result = await request('');
  csrfToken = result.csrfToken;
  return result;
}
export const createDraft = file => request('/drafts', { projectId: file.projectId, jobId: file.jobId, fileId: file.id });
export const getPreview = id => request('/drafts/' + encodeURIComponent(id) + '/preview');
export const updateDraft = (id, action, body) => request('/drafts/' + encodeURIComponent(id) + '/' + action, body);
