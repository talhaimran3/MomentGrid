import { scopedDocument } from './studio-groups.js';
import { randomUUID } from 'node:crypto';
import { reserveWorkspaceStorage, jobStorageAllowance } from './studio-storage.js';

const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };

export async function inspectRetryableStudioJob({ owner, projectId, jobId, db, queue }) {
  const project = await db.studioProject.findFirst({
    where: { id: projectId, owner },
    select: { id: true, owner: true, document: true }
  });
  if (!project) fail(404, 'Project not found.');

  const previousRecord = await db.studioJob.findFirst({
    where: { id: jobId, projectId }
  });
  if (!previousRecord || previousRecord.kind === 'workflow' || previousRecord.state !== 'failed' ||
      ['moments', 'ranking-analysis'].includes(previousRecord.kind) || previousRecord.result?.leftovers?.length) {
    fail(409, 'Only failed Studio jobs without leftover outputs can be retried. Start moment or ranking analysis again to reconfirm consent.');
  }

  const previousJob = await queue.getJob(previousRecord.id);
  if (!previousJob || await previousJob.getState() !== 'failed' ||
      previousJob.data.projectId !== projectId || previousJob.name !== 'studio-' + previousRecord.kind) {
    fail(409, 'Original job parameters unavailable. Rerun in Studio.');
  }
  if (JSON.stringify(previousJob.data.doc) !== JSON.stringify(scopedDocument(project.document,previousRecord.groupId))) {
    fail(409, 'Project changed. Review and rerun in Studio.');
  }

  return { project, previousRecord, previousJob };
}

export async function retryStudioJob({ owner, projectId, jobId, db, queue }) {
  const { previousRecord, previousJob } = await inspectRetryableStudioJob({
    owner, projectId, jobId, db, queue
  });
  const id = randomUUID();

  await db.$transaction(async tx => {
    if (await tx.studioJob.count({
      where: { projectId, state: { in: ['waiting', 'active', 'pausing', 'cancelling'] } }
    })) fail(409, 'A project job is already running.');
    if (await tx.studioJob.count({
      where: { projectId, kind: { notIn: ['workflow-template','daily-production','project-version','design-preset'] } }
    }) >= 20) fail(409, 'Project processing limit reached (20 jobs).');
    await reserveWorkspaceStorage(tx, jobStorageAllowance(previousRecord.kind));
    await tx.studioJob.create({
      data: { id, projectId, groupId:previousRecord.groupId || null, kind: previousRecord.kind }
    });
  }, { isolationLevel: 'Serializable' });

  try {
    await queue.add(previousJob.name, { ...previousJob.data, id }, { jobId: id, attempts: 1 });
  } catch {
    await db.studioJob.update({
      where: { id },
      data: { state: 'failed', result: { diagnostic: {
        stage: 'Queue submission',
        code: 'QUEUE_UNAVAILABLE',
        detail: 'Queue submission unavailable. Check Redis and the media worker.'
      } } }
    });
    fail(503, 'Queue unavailable. Try again later.');
  }

  return { id, projectId, kind: previousRecord.kind };
}
