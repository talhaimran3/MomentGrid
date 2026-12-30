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

async function monitorQuotaThresholds({ db, owner, policy, dayStart, dayKey, report }) {
  if (!policy) return;
  const thresholds = [];
  const providerLimits = policy.providerLimits && typeof policy.providerLimits === 'object'
    ? policy.providerLimits : {};
  for (const [provider, limit] of Object.entries(providerLimits)) {
    if (Number.isInteger(limit) && limit > 0) {
      thresholds.push({ provider, model: null, tokenLimit: limit, requestLimit: null, scope: 'provider' });
    }
  }
  const chain = Array.isArray(policy.chain) ? policy.chain : [];
  for (const item of chain) {
    if (!item || typeof item.provider !== 'string' || typeof item.model !== 'string') continue;
    const tokenLimit = Number.isInteger(item.dailyTokenLimit) && item.dailyTokenLimit > 0 ? item.dailyTokenLimit : null;
    const requestLimit = Number.isInteger(item.dailyRequestLimit) && item.dailyRequestLimit > 0 ? item.dailyRequestLimit : null;
    if (tokenLimit || requestLimit) {
      thresholds.push({ provider: item.provider, model: item.model, tokenLimit, requestLimit, scope: 'model' });
    }
  }

  for (const item of thresholds) {
    const where = {
      provider: item.provider,
      ...(item.model ? { model: item.model } : {}),
      createdAt: { gte: dayStart }
    };
    let usedTokens = null;
    let usedRequests = null;
    if (item.tokenLimit) {
      const aggregate = await db.aiUsageEvent.aggregate({ where, _sum: { totalTokens: true } });
      usedTokens = Number(aggregate._sum.totalTokens) || 0;
    }
    if (item.requestLimit) {
      usedRequests = await db.aiUsageEvent.count({ where: { ...where, status: { not: 'skipped' } } });
    }
    const tokenPercent = item.tokenLimit ? usedTokens / item.tokenLimit * 100 : 0;
    const requestPercent = item.requestLimit ? usedRequests / item.requestLimit * 100 : 0;
    const percent = Math.max(tokenPercent, requestPercent);
    if (percent < 80) continue;

    const parts = [];
    if (item.tokenLimit && tokenPercent >= 80) {
      parts.push(usedTokens.toLocaleString('en-US') + ' of ' + item.tokenLimit.toLocaleString('en-US') + ' tracked tokens');
    }
    if (item.requestLimit && requestPercent >= 80) {
      parts.push(usedRequests.toLocaleString('en-US') + ' of ' + item.requestLimit.toLocaleString('en-US') + ' tracked requests');
    }
    await saveNotification(db, owner, {
      type: 'quota_threshold',
      severity: percent >= 100 ? 'critical' : 'warning',
      title: percent >= 100 ? 'A tracked AI usage limit was reached' : 'AI usage is nearing a tracked limit',
      message: item.provider + (item.model ? ' · ' + item.model : ' · shared provider threshold') +
        ' has used ' + parts.join(' and ') + ' today (UTC). MomentGrid may skip this model or provider at the configured limit. This is application-tracked usage, not a provider account balance or billing statement.',
      dedupeKey: 'quota-threshold:' + item.scope + ':' + item.provider + ':' + (item.model || 'shared') + ':' + dayKey + ':' + (percent >= 100 ? '100' : '80')
    });
    report.notifications++;
  }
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
  const dayKey = dateKey(now);
  const quotaPolicy = await db.aiRoutingPolicy.findUnique({ where: { id: 'workspace' } });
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
      const isTranscription = /transcrib/i.test(job.kind || '') || /transcrib|whisper/i.test([diagnostic.stage, diagnostic.code, diagnostic.detail].filter(Boolean).join(' '));
      await saveNotification(db, owner, {
        type: 'job_failed',
        severity: 'warning',
        title: isTranscription ? 'A transcription job failed' : 'A Studio job failed',
        message: (isTranscription ? 'Transcription failed in ' : '') + (text(project?.document?.name, 100) || 'A project') + ' · ' + text(job.kind, 50) +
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

    await monitorQuotaThresholds({ db, owner, policy: quotaPolicy, dayStart, dayKey, report });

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
      dedupeKey: 'daily-summary:' + dayKey
    });
    report.notifications++;
  }

  return report;
}
