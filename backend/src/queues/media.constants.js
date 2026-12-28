export const MEDIA_QUEUE_NAME = 'momentgrid-media';
export const DIAGNOSTIC_JOB = 'diagnostic';
export const FFMPEG_DIAGNOSTIC_JOB = 'ffmpeg-diagnostic';
export const RENDER_CHECK_TTL_SECONDS = 86400;
export const HEARTBEAT_INTERVAL_MS = 30000;
export const HEARTBEAT_TTL_SECONDS = 90;

export function heartbeatKey(queueName = MEDIA_QUEUE_NAME) {
  return `momentgrid:worker:heartbeat:${queueName}`;
}

export function renderCheckKey(queueName = MEDIA_QUEUE_NAME) {
  return `momentgrid:worker:ffmpeg:${queueName}`;
}

export const ANALYSIS_JOBS = Object.freeze({
  scene: 'scene-diagnostic',
  transcription: 'transcription-diagnostic',
  duplicate: 'duplicate-diagnostic'
});

export function analysisCheckKey(kind, queueName = MEDIA_QUEUE_NAME) {
  return `momentgrid:worker:analysis:${kind}:${queueName}`;
}
