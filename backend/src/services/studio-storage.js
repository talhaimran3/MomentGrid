import { MAX_OUTPUT } from './studio-document.js';

export const MIB = 1024 * 1024;
const MAX_WORKSPACE_MB = 5120;
// Logical headroom for database documents, versions and job records; not measured R2 bytes.
export const PROJECT_RESERVE = 16 * MIB;

export function workspaceStorageLimit(env = process.env) {
  const value = Number(env.STUDIO_WORKSPACE_STORAGE_MB || MAX_WORKSPACE_MB);
  if (!Number.isInteger(value) || value < 1 || value > MAX_WORKSPACE_MB) {
    throw new Error('STUDIO_WORKSPACE_STORAGE_MB must be between 1 and 5120.');
  }
  return value * MIB;
}

export function jobStorageAllowance(kind) {
  if (['render', 'extract', 'workflow'].includes(kind)) return MAX_OUTPUT;
  if (['proxy', 'voiceover'].includes(kind)) return 50 * MIB;
  return 0;
}

function validSize(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function measureProjectStorage(project) {
  let storedBytes = 0;
  let reservedBytes = PROJECT_RESERVE;
  for (const asset of project.assets || []) {
    const size = validSize(asset.sizeBytes);
    if (asset.ready === false) reservedBytes += size;
    else storedBytes += size;
  }
  for (const job of project.jobs || []) {
    const allowance = jobStorageAllowance(job.kind);
    if (!allowance) continue;
    const size = validSize(job.result?.size);
    storedBytes += size;
    // Keep the reservation for failed, cancelled or paused jobs: an object may
    // exist without a receipt, and workflows can resume. Delete the project to release it.
    const settled = job.state === 'completed' ||
      (job.kind === 'workflow' && ['awaiting_approval', 'rejected'].includes(job.state));
    if (!settled || !size || job.result?.leftovers?.length) {
      reservedBytes += Math.max(0, allowance - size);
    }
  }
  return { storedBytes, reservedBytes, usedBytes: storedBytes + reservedBytes };
}

export async function workspaceStorage(db) {
  const projects = await db.studioProject.findMany({
    select: {
      id: true,
      assets: { select: { sizeBytes: true, ready: true } },
      jobs: { where: { kind: { in: ['render', 'extract', 'workflow', 'proxy', 'voiceover'] } },
        select: { kind: true, state: true, result: true } }
    }
  });
  const byProject = new Map();
  let storedBytes = 0;
  let reservedBytes = 0;
  for (const project of projects) {
    const usage = measureProjectStorage(project);
    byProject.set(project.id, usage);
    storedBytes += usage.storedBytes;
    reservedBytes += usage.reservedBytes;
  }
  const limitBytes = workspaceStorageLimit();
  const usedBytes = storedBytes + reservedBytes;
  return { byProject, summary: {
    limitBytes, usedBytes, storedBytes, reservedBytes,
    availableBytes: Math.max(0, limitBytes - usedBytes), projectCount: projects.length
  } };
}

// Call inside the same serializable transaction as the project, asset or job reservation.
export async function reserveWorkspaceStorage(db, bytes) {
  if (!bytes) return;
  const { summary } = await workspaceStorage(db);
  if (bytes > summary.availableBytes) {
    throw Object.assign(new Error('Workspace storage allowance reached. Delete an unused project to free space.'), {
      status: 413, code: 'QuotaExceeded'
    });
  }
}
