import { DIAGNOSTIC_JOB, FFMPEG_DIAGNOSTIC_JOB } from '../queues/media.constants.js';
import { runFFmpegDiagnostic } from '../integrations/media/ffmpeg.js';

export async function processMediaJob(job, recordRenderCheck = async () => {}) {
  if (job.name === FFMPEG_DIAGNOSTIC_JOB) {
    await job.updateProgress(10);
    let result;
    try {
      result = await runFFmpegDiagnostic();
    } catch {
      await recordRenderCheck({ ok: false, checkedAt: new Date().toISOString() });
      throw new Error('FFmpeg diagnostic failed. Check worker binaries, H.264 encoder and scratch directory.');
    }
    await job.updateProgress(100);
    await recordRenderCheck({ ok: true, checkedAt: new Date().toISOString() });
    return { ok: true, type: FFMPEG_DIAGNOSTIC_JOB, ...result };
  }
  if (job.name !== DIAGNOSTIC_JOB) {
    job.discard();
    throw new Error('Unsupported media job type.');
  }
  await job.updateProgress(50);
  await job.updateProgress(100);
  return { ok: true, type: DIAGNOSTIC_JOB };
}
