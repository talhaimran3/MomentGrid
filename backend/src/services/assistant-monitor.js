import { randomUUID } from 'node:crypto';
import Redis from 'ioredis';
import prisma from '../config/prisma.js';
import { isAllowedEmail, listAllowedEmails } from '../config/allowedEmails.js';
import { redisConnectionOptions } from '../config/redis.js';
import { HEARTBEAT_TTL_SECONDS, heartbeatKey } from '../queues/media.constants.js';

const minute = 60 * 1000;
const text = (value, max = 360) => typeof value === 'string' ? value.slice(0, max) : '';
const dateKey = value => value.toISOString().slice(0, 10);

export async function getMediaWorkerHealth({
  redisUrl = process.env.REDIS_URL,
  now = Date.now(),
  RedisClient = Redis
} = {}) {
  if (!redisUrl) {
    return {
      redis: 'not_configured',
      worker: 'unknown',
      lastHeartbeatAt: null,
      ageSeconds: null,
      message: 'REDIS_URL is not configured.'
    };
  }

  let client;
  try {
    client = new RedisClient({
      ...redisConnectionOptions(redisUrl),
      lazyConnect: true,
      connectTimeout: 2000,
      maxRetriesPerRequest: 1,
      retryStrategy: () => null,
      enableOfflineQueue: false
    });
    client.on('error', () => {});
    await client.connect();
    await client.ping();
    const value = await client.get(heartbeatKey());
    const timestamp = Number(value);
    const ageSeconds = Number.isFinite(timestamp) && timestamp > 0
      ? Math.max(0, Math.floor((now - timestamp) / 1000))
      : null;
    const online = ageSeconds !== null && ageSeconds <= HEARTBEAT_TTL_SECONDS;
    return {
      redis: 'connected',
      worker: online ? 'online' : 'offline',
      lastHeartbeatAt: ageSeconds === null ? null : new Date(timestamp).toISOString(),
      ageSeconds,
      message: online
        ? 'Media worker heartbeat is current.'
        : 'Redis is reachable, but the media worker heartbeat is missing or stale.'
    };
  } catch {
    return {
      redis: 'unavailable',
      worker: 'unknown',
      lastHeartbeatAt: null,
      ageSeconds: null,
      message: 'Redis could not be reached, so media worker status cannot be confirmed.'
    };
  } finally {
    if (client) {
      try {
        if (client.status === 'ready') await client.quit();
        else client.disconnect();
      } catch { client.disconnect(); }
    }
  }
}

async function saveNotification(db, owner, notification) {
  const data = {
    id: randomUUID(),
    owner,
    type: notification.type,
    severity: notification.severity,
    title: text(notification.title, 120),
    message: text(notification.message, 900),
    dedupeKey: notification.dedupeKey,
    resourceId: notification.resourceId || null
  };
  await db.assistantNotification.upsert({
    where: { owner_dedupeKey: { owner, dedupeKey: data.dedupeKey } },
    create: data,
    update: {
      severity: data.severity,
      title: data.title,
      message: data.message,
      resourceId: data.resourceId
    }
  });
}

function summarizeJobs(jobs) {
  const counts = { completed: 0, failed: 0, active: 0, waiting: 0, other: 0 };
  for (const job of jobs) {
    if (job.state === 'completed') counts.completed++;
    else if (job.state === 'failed') counts.failed++;
    else if (['active', 'pausing', 'cancelling'].includes(job.state)) counts.active++;
    else if (job.state === 'waiting') counts.waiting++;
    else counts.other++;
  }
  return counts;
}

export async function runAssistantMonitoring({ db = prisma, now = new Date(), workerHealth = getMediaWorkerHealth } = {}) {
  const owners = listAllowedEmails().filter(isAllowedEmail);
  const worker = await workerHealth({ now: now.getTime() });
  const hourKey = Math.floor(now.getTime() / (60 * minute));
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const since24h = new Date(now.getTime() - 24 * 60 * minute);
  const sinceHour = new Date(now.getTime() - 60 * minute);
  const report = { ownersChecked: owners.length, worker: worker.worker, redis: worker.redis, notifications: 0 };

  for (const owner of owners) {
    const projects = await db.studioProject.findMany({
      where: { owner },
      select: { id: true, document: true }
    });
    const projectIds = projects.map(project => project.id);
    const jobs = projectIds.length ? await db.studioJob.findMany({
      where: {
        projectId: { in: projectIds },
        OR: [
          { state: 'failed', createdAt: { gte: since24h } },
          { state: 'waiting' },
          { createdAt: { gte: dayStart } }
        ]
      },
      orderBy: { createdAt: 'desc' },
      take: 250,
      select: { id: true, projectId: true, kind: true, state: true, progress: true, result: true, createdAt: true }
    }) : [];

    if (worker.redis === 'connected' && worker.worker === 'offline') {
      await saveNotification(db, owner, {
        type: 'worker_offline',
        severity: 'critical',
        title: 'Media worker is offline',
        message: 'Redis is reachable, but the media worker heartbeat is missing or older than 90 seconds. Processing may remain queued. Check the worker process and its logs.',
        dedupeKey: 'worker-offline:' + hourKey
      });
      report.notifications++;
    } else if (worker.redis === 'unavailable') {
      await saveNotification(db, owner, {
        type: 'queue_unavailable',
        severity: 'warning',
        title: 'Queue monitoring is unavailable',
        message: 'MomentGrid cannot reach Redis to confirm media worker health. Check the Redis connection before starting more processing jobs.',
        dedupeKey: 'redis-unavailable:' + hourKey
      });
      report.notifications++;
    }

    for (const job of jobs.filter(item => item.state === 'failed' && item.createdAt >= since24h)) {
      const diagnostic = job.result?.diagnostic || {};
      const project = projects.find(item => item.id === job.projectId);
      await saveNotification(db, owner, {
        type: 'job_failed',
        severity: 'warning',
        title: job.kind === 'transcription' ? 'A transcription job failed' : 'A Studio job failed',
        message: (job.kind === 'transcription' ? 'Transcription failed in ' : '') + (text(project?.document?.name, 100) || 'A project') + ' · ' + text(job.kind, 50) +
          (diagnostic.stage ? ' · ' + text(diagnostic.stage, 90) : '') +
          (diagnostic.detail ? ' — ' + text(diagnostic.detail, 260) : ' — Open Processing to inspect the diagnostic.'),
        dedupeKey: 'job-failed:' + job.id,
        resourceId: job.id
      });
      report.notifications++;
    }

    for (const job of jobs.filter(item => item.state === 'waiting' && item.createdAt < new Date(now.getTime() - 10 * minute))) {
      await saveNotification(db, owner, {
        type: 'job_waiting',
        severity: 'warning',
        title: 'A processing job is waiting unusually long',
        message: 'A Studio job has remained in the waiting state for more than 10 minutes. Check Redis, the media worker and the Processing page.',
        dedupeKey: 'job-waiting:' + job.id,
        resourceId: job.id
      });
      report.notifications++;
    }

    const events = await db.aiUsageEvent.findMany({
      where: { createdAt: { gte: sinceHour } },
      select: { provider: true, model: true, status: true }
    });
    const byProvider = new Map();
    for (const event of events) {
      if (!event.provider) continue;
      const current = byProvider.get(event.provider) || { attempts: 0, failures: 0 };
      current.attempts++;
      if (event.status === 'failed') current.failures++;
      byProvider.set(event.provider, current);
    }
    for (const [provider, totals] of byProvider) {
      if (totals.attempts < 3 || totals.failures / totals.attempts < 0.6) continue;
      await saveNotification(db, owner, {
        type: 'provider_unavailable',
        severity: 'warning',
        title: 'AI provider failures detected',
        message: provider + ' had ' + totals.failures + ' failed attempts out of ' + totals.attempts +
          ' recorded attempts in the last hour. Review AI Models and the provider connection before relying on it.',
        dedupeKey: 'provider-failures:' + provider + ':' + hourKey
      });
      report.notifications++;
    }

    const dailyJobs = jobs.filter(job => job.createdAt >= dayStart);
    const counts = summarizeJobs(dailyJobs);
    const dailyEvents = await db.aiUsageEvent.findMany({
      where: { createdAt: { gte: dayStart } },
      select: { totalTokens: true, status: true }
    });
    const totalTokens = dailyEvents.reduce((sum, event) => sum + (Number(event.totalTokens) || 0), 0);
    const dailyMessage = 'Today (UTC): ' + dailyJobs.length + ' Studio jobs (' +
      counts.completed + ' completed, ' + counts.failed + ' failed, ' + counts.active +
      ' active, ' + counts.waiting + ' waiting); ' + dailyEvents.length +
      ' recorded AI attempts and ' + totalTokens.toLocaleString('en-US') + ' reported tokens. ' +
      'Worker: ' + worker.worker + '. This report covers recorded application activity only.';
    await saveNotification(db, owner, {
      type: 'daily_summary',
      severity: counts.failed ? 'warning' : 'info',
      title: 'Daily workspace report',
      message: dailyMessage,
      dedupeKey: 'daily-summary:' + dateKey(now)
    });
    report.notifications++;
  }

  return report;
}
