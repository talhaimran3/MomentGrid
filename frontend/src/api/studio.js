const base = (import.meta.env.VITE_API_BASE_URL || '') + '/api/studio';
let csrfToken;
async function request(path, options = {}) {
  const response = await fetch(base + path, {
    credentials: 'include', cache: 'no-store', ...options,
    headers: { ...(csrfToken ? { 'X-MomentGrid-Studio': csrfToken } : {}), ...options.headers }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Studio request failed (' + response.status + ').');
  return data;
}
async function mutation(path, method, body) {
  if (!csrfToken) await listProjects();
  return request(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}
export async function listProjects() {
  const data = await request('');
  csrfToken = data.csrfToken;
  return data.projects;
}
export const createProject = doc => mutation('', 'POST', doc);
export const loadProject = id => request('/' + id);
export const saveProject = (id, doc) => mutation('/' + id, 'PUT', doc);
export const deleteProject = id => mutation('/' + id, 'DELETE');
export async function uploadAsset(id, asset) {
  if (!csrfToken) await listProjects();
  return request('/' + id + '/media/' + asset.id, {
    method: 'PUT', headers: { 'Content-Type': 'application/octet-stream', 'X-Media-Type': asset.file.type },
    body: asset.file
  });
}
export const startJob = (id, settings) => mutation('/' + id + '/jobs', 'POST', settings);
export const getJob = (id, jobId) => request('/' + id + '/jobs/' + jobId);

export const cancelJob = (id, jobId) => mutation('/' + id + '/jobs/' + jobId, 'DELETE');
