import prisma from '../config/prisma.js';
import { processKnowledgeIndex } from '../services/knowledge-engine.js';
import { processAutomation, taskName } from '../services/automation.js';
import { processResearchRun } from '../services/research.js';
import { processPublishingAnalysis, processPublishingUpload } from '../services/publishing-worker.js';
import { processStudioJob } from '../services/studio-worker.js';
import { DIAGNOSTIC_JOB, FFMPEG_DIAGNOSTIC_JOB, ANALYSIS_JOBS } from '../queues/media.constants.js';
import { runPythonDiagnostic } from '../integrations/media/python-analysis.js';
import { runFFmpegDiagnostic } from '../integrations/media/ffmpeg.js';

export async function processMediaJob(job, recordRenderCheck = async () => {}) {
  if (job.name === 'knowledge-index') return processKnowledgeIndex(job,prisma);
  if (job.name === taskName) return processAutomation(job);
  if (job.name === 'research-analysis') return processResearchRun(job);
  if (job.name === 'publishing-analysis') return processPublishingAnalysis(job);
  if (job.name === 'publishing-upload') return processPublishingUpload(job);
  if (['studio-render', 'studio-transcription', 'studio-extract', 'studio-scenes', 'studio-moments', 'studio-voiceover', 'studio-ranking-commentary', 'studio-ranking-analysis', 'studio-proxy'].includes(job.name)) return processStudioJob(job);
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
  const kind = Object.keys(ANALYSIS_JOBS).find(key => ANALYSIS_JOBS[key] === job.name);
  if (kind) {
    await job.updateProgress(10);
    let result;
    try {
      result = await runPythonDiagnostic(kind);
    } catch {
      await recordRenderCheck({ ok: false, checkedAt: new Date().toISOString() }, kind);
      throw new Error('Analysis diagnostic failed. Check Python dependencies, FFmpeg and local model files.');
    }
    await job.updateProgress(100);
    await recordRenderCheck({ ok: true, checkedAt: new Date().toISOString() }, kind);
    return { ok: true, type: job.name, ...result };
  }
  if (job.name !== DIAGNOSTIC_JOB) {
    job.discard();
    throw new Error('Unsupported media job type.');
  }
  await job.updateProgress(50);
  await job.updateProgress(100);
  return { ok: true, type: DIAGNOSTIC_JOB };
}
