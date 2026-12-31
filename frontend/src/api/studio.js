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
export async function listProjectWorkspace() {
  const data = await request('');
  csrfToken = data.csrfToken;
  return data;
}
export async function listProjects() {
  return (await listProjectWorkspace()).projects;
}
export const createProject = doc => mutation('', 'POST', doc);
export const requestStudioEdit = body => mutation('/edit-assistant', 'POST', body);
const scopeQuery = group => group ? '?group=' + encodeURIComponent(group) : '';
export const getWorkspaceActivity = () => request('/activity');
export const getProjectActivity = id => request('/'+id+'/activity');
export const loadProject = (id, group) => request('/' + id + scopeQuery(group));
export const saveProject = (id, doc, group, revision) => mutation('/' + id + scopeQuery(group), 'PUT', {...doc,...(revision?{revision}:{})});
export const createEditGroup = (id, data) => mutation('/' + id + '/groups','POST',data);
export const renameEditGroup = (id,group,name,revision) => mutation('/'+id+'/groups/'+group+'/rename','POST',{name,revision});
export const deleteEditGroup = (id,group,revision) => mutation('/'+id+'/groups/'+group,'DELETE',{revision});
export const renameProjectAsset = (id,asset,name,revision) => mutation('/'+id+'/media/'+asset+'/rename','POST',{name,revision});
export const deleteProjectAsset = (id,asset) => mutation('/'+id+'/media/'+asset,'DELETE',{});
export const updateProjectMetadata = (id, details) => mutation('/' + id + '/metadata', 'POST', details);
export const deleteProject = id => mutation('/' + id, 'DELETE');
export async function uploadAsset(id, asset) {
  if (!csrfToken) await listProjects();
  const path = '/' + id + '/media/' + asset.id;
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
export const startJob = (id, settings, group) => mutation('/' + id + '/jobs' + scopeQuery(group), 'POST', settings);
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

export const retryJob = (id, jobId) => mutation('/' + id + '/jobs/' + jobId + '/retry', 'POST', {});

export const listDesignPresets = () => request('/design-presets');
export const saveDesignPreset = (id,name,design) => mutation('/'+id+'/design-presets','POST',{name,design});
export const listVersions = id => request('/'+id+'/versions');
export const saveVersion = (id,name) => mutation('/'+id+'/versions','POST',{name});
export const changeVersion = (id,versionId,action) => mutation('/'+id+'/versions/'+versionId,'POST',{action});
