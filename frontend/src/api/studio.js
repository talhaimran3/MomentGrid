const base = (import.meta.env?.VITE_API_BASE_URL || '') + '/api/studio';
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
  const path = '/' + id + '/media/' + asset.id;
  if (asset.file.size > 50 * 1024 * 1024) {
    const reservation = await mutation(path + '/upload', 'POST', { mimeType: asset.file.type, sizeBytes: asset.file.size });
    if (reservation.ready) return reservation;
    try {
      const response = await fetch(reservation.url, { method: 'PUT', headers: { 'Content-Type': asset.file.type, 'If-None-Match': '*' }, body: asset.file });
      if (!response.ok && response.status !== 412) throw new Error('Upload failed (' + response.status + ').');
    } catch (error) {
      // A successful PUT with a lost CORS response can still be verified server-side.
      try { return await mutation(path + '/complete', 'POST', {}); }
      catch { throw new Error('Direct upload failed. Check private R2 CORS configuration and retry.'); }
    }
    return mutation(path + '/complete', 'POST', {});
  }
  return request(path, {
    method: 'PUT', headers: { 'Content-Type': 'application/octet-stream', 'X-Media-Type': asset.file.type },
    body: asset.file
  });
}
export const startJob = (id, settings) => mutation('/' + id + '/jobs', 'POST', settings);
export const getJob = (id, jobId) => request('/' + id + '/jobs/' + jobId);

export async function downloadVoiceover(id, jobId) {
  const response = await fetch(base + '/' + id + '/jobs/' + jobId + '/download', {
    credentials: 'include',
    cache: 'no-store'
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'Voiceover download failed (' + response.status + ').');
  }
  return response.blob();
}

export const cancelJob = (id, jobId) => mutation('/' + id + '/jobs/' + jobId, 'DELETE');
