import { outputKey, clipKey, assetKey, validId, MAX_OUTPUT } from './studio-document.js';

export function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

export function exportFiles(job) {
  if (job.state !== 'completed' || !validId(job.id) || !validId(job.projectId)) return [];
  const automated = job.kind === 'workflow';
  if (automated && (!job.result?.approvedAt || !job.result.etag || job.result.approvedETag !== job.result.etag)) return [];
  const full = automated || job.kind === 'render';
  const label = automated ? 'Automated draft ' + job.id.slice(0,8) : 'Full video';
  const files = full
    ? [{ id: job.id, label, format: 'mp4', size: job.result?.size, quality: job.result?.quality }]
    : job.kind === 'extract' && Array.isArray(job.result?.files) ? job.result.files : [];
  return files.filter(f => validId(f.id) && ['mp4', 'webm'].includes(f.format) &&
    Number.isSafeInteger(f.size) && f.size > 0 && f.size <= MAX_OUTPUT).map(f => ({
    id: f.id, jobId: job.id, projectId: job.projectId, label: f.label || 'Clip',
    format: f.format, size: f.size, quality: f.quality,
    key: full ? outputKey(job.projectId, job.id) : clipKey(job.projectId, job.id, f.id, f.format)
  }));
}

export function thumbnailFiles(project) {
  return (project.assets || []).filter(a => a.ready && ['image/jpeg', 'image/png'].includes(a.mimeType) && a.sizeBytes <= 2 * 1024 * 1024)
    .map(a => ({ id: a.id, label: project.document?.assets?.find(x => x.id === a.id)?.name || a.id, key: assetKey(project.id, a.id) }));
}

function clean(value, max, label, required = false) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim()) || /[<>]/.test(value)) fail(400, 'Invalid ' + label + '.');
  return value.trim();
}

function list(value, max, label) {
  if (!Array.isArray(value) || value.length > max) fail(400, 'Invalid ' + label + '.');
  return [...new Set(value.map(v => clean(v, 100, label, true)))];
}

export function validateMetadata(body, now = Date.now(), approving = false) {
  const title = clean(body.title, 100, 'title', approving);
  const description = clean(body.description, 5000, 'description');
  const tags = list(body.tags, 30, 'tags');
  const hashtags = list(body.hashtags, 15, 'hashtags');
  if (hashtags.some(h => !/^#[\p{L}\p{N}_]+$/u.test(h))) fail(400, 'Hashtags must start with # and contain no spaces.');
  // YouTube counts quoted multi-word tags and separators against its 500-character limit.
  if (tags.map(t => t.includes(' ') ? '"' + t + '"' : t).join(',').length > 500) fail(400, 'Tags exceed YouTube’s 500-character limit.');
  if (Buffer.byteLength([description, hashtags.join(' ')].filter(Boolean).join('\n\n'), 'utf8') > 5000) fail(400, 'Description with hashtags exceeds 5,000 bytes.');
  if (!['PRIVATE', 'UNLISTED', 'PUBLIC'].includes(body.privacyStatus)) fail(400, 'Select a visibility.');
  if (!['1','2','10','15','17','19','20','22','23','24','25','26','27','28','29'].includes(body.categoryId)) fail(400, 'Select a category.');
  const scheduledAt = body.scheduledAt ? new Date(body.scheduledAt) : null;
  if (scheduledAt && (!Number.isFinite(scheduledAt.getTime()) || scheduledAt.getTime() <= now + 600000 || body.privacyStatus !== 'PRIVATE')) fail(400, 'Schedule at least 10 minutes ahead with Private visibility.');
  if (approving && (typeof body.madeForKids !== 'boolean' || typeof body.containsSyntheticMedia !== 'boolean' || body.approval !== true || body.rightsConfirmed !== true)) fail(400, 'Confirm audience, synthetic media disclosure, publishing approval and content rights.');
  return { title, description, tags, hashtags, privacyStatus: body.privacyStatus, categoryId: body.categoryId,
    madeForKids: typeof body.madeForKids === 'boolean' ? body.madeForKids : null,
    containsSyntheticMedia: typeof body.containsSyntheticMedia === 'boolean' ? body.containsSyntheticMedia : null, scheduledAt };
}

export function parseSuggestions(output) {
  let data;
  try { data = JSON.parse(output.trim().replace(/^\x60\x60\x60(?:json)?\s*/i, '').replace(/\s*\x60\x60\x60$/, '')); }
  catch { fail(422, 'Model did not return valid metadata JSON. Try another model.'); }
  const cleanData = validateMetadata({ ...data, privacyStatus: 'PRIVATE', categoryId: '22' });
  if (!cleanData.title || !cleanData.description || !cleanData.tags.length) fail(422, 'Model returned incomplete metadata.');
  return { title: cleanData.title, description: cleanData.description, tags: cleanData.tags, hashtags: cleanData.hashtags };
}

export function youtubeSnippet(record) {
  return {
    title: record.title,
    description: [record.description, record.hashtags.join(' ')].filter(Boolean).join('\n\n'),
    tags: record.tags, categoryId: record.categoryId
  };
}
