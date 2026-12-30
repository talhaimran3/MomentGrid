import { exportFiles, fail, thumbnailFiles } from './publishing.js';
import { validId } from './studio-document.js';

export function checkReport(report) {
  if (report?.version !== 2 || !Array.isArray(report.blockers) || !Array.isArray(report.warnings) ||
      !Array.isArray(report.duplicates) || !report.sources?.length || !Array.isArray(report.sources) ||
      !report.sources.every(source => validId(source.id)) ||
      typeof report.narration?.required !== 'boolean' || typeof report.narration.audible !== 'boolean') {
    fail(409, 'Render again to generate a complete source and quality report.');
  }
  if (report.blockers.length) fail(409, report.blockers[0]);
  if (report.narration.required && !report.narration.audible) fail(409, 'Required voiceover missing.');
  if (report.truePeak !== null && (!Number.isFinite(report.truePeak) || report.truePeak >= 0)) {
    fail(409, 'Review audio peaks and render again.');
  }
}

export function checkRankingReport(report) {
  try { checkReport(report); }
  catch (error) {
    error.publicDetail = error.message;
    throw error;
  }
  const reject = message => {
    throw Object.assign(new Error(message), { status: 409, publicDetail: message });
  };
  const freezeWarning = report.warnings.find(message =>
    /^Check (?:still|black) footage at /.test(message)
  );
  if (freezeWarning) reject(freezeWarning);
  if (report.duplicates.length) reject('Potential duplicate clips detected. Replace the repeated footage and render again.');
  if (report.warnings.includes('Repeated source selection.')) {
    reject('The same source segment is used more than once. Review the ranking list and render again.');
  }
}

export function checkPermissions(report, thumbnailId, permissions) {
  const ids = new Set(report.sources.map(source => source.id));
  if (thumbnailId) ids.add(thumbnailId);
  if (!Array.isArray(permissions) || permissions.length !== ids.size) fail(400, 'Confirm permission for each source.');
  return permissions.map(item => {
    if (!ids.delete(item?.id) || !['original','licensed','authorized','public-domain'].includes(item.basis)) {
      fail(400, 'Select a valid permission for every source.');
    }
    return { id: item.id, basis: item.basis };
  });
}

export async function reviewExport(db, record, thumbnailKey) {
  const [projectId, jobId, fileId] = (record.mediaAsset.sourceReference || '').split('/');
  if (!record.owner || ![projectId, jobId, fileId].every(validId)) fail(409, 'Missing export reference.');
  const job = await db.studioJob.findFirst({
    where: { id: jobId, projectId, project: { owner: record.owner }, state: 'completed' },
    include: { project: { include: { assets: true } } }
  });
  const file = job && exportFiles(job).find(item => item.id === fileId);
  if (!file || file.key !== record.mediaAsset.storageKey || file.size !== Number(record.mediaAsset.sizeBytes)) {
    fail(409, 'Export has changed or no longer exists.');
  }
  checkReport(file.quality);
  const thumbnail = thumbnailKey && thumbnailFiles(job.project).find(item => item.key === thumbnailKey);
  if (thumbnailKey && !thumbnail) fail(409, 'Thumbnail is no longer available.');
  return { job, file, thumbnailId: thumbnail?.id || null };
}

export async function verifyApproval(db, record) {
  const { job, file, thumbnailId } = await reviewExport(db, record, record.thumbnailKey);
  const review = job.result.reviews?.[file.id];
  if (!review || review.draftId !== record.id || review.owner !== record.owner ||
      review.channelId !== record.channelId || review.thumbnailId !== thumbnailId ||
      review.approvedAt !== record.approvedAt.toISOString()) fail(409, 'Approval does not match this export.');
  checkPermissions(file.quality, thumbnailId, review.permissions);
  if (job.kind === 'workflow') return job.result.approvedETag;
}
