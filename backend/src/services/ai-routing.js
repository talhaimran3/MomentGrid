import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import prisma from '../config/prisma.js';
import { aiProviders, createAIService } from './ai.js';
import { MAX_CHAIN_MODELS, resolveTaskChains, unpackRoutingChain, packRoutingChain } from './ai-task-routing.js';

const allowed = new Set(aiProviders({}).filter(p => p.id !== 'openai').map(p => p.id));
const emptyPolicy = { chain: [], providerLimits: {} };
const retryable = new Set([402, 409, 429, 502, 503, 504]);
const nowDay = () => new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z');
const key = entry => JSON.stringify([entry.provider, entry.model]);
const fail = (status, message) => Object.assign(new Error(message), { status });
const limit = value => Number.isInteger(value) && value > 0 && value <= 100000000;

export function validateChain(entries) {
  if (!Array.isArray(entries) || entries.length > MAX_CHAIN_MODELS) throw fail(400, 'Choose up to 16 approved free models.');
  const seen = new Set();
  return entries.map(entry => {
    if (!entry || !allowed.has(entry.provider) || typeof entry.model !== 'string' ||
      !entry.model.trim() || entry.model.length > 200 || /[\x00-\x1f]/.test(entry.model) ||
      (entry.dailyTokenLimit != null && !limit(entry.dailyTokenLimit)) ||
      (entry.dailyRequestLimit != null && !limit(entry.dailyRequestLimit))) throw fail(400, 'Invalid fallback model or tracked usage threshold.');
    const item = {
      provider: entry.provider,
      model: entry.model,
      dailyTokenLimit: entry.dailyTokenLimit ?? null,
      dailyRequestLimit: entry.dailyRequestLimit ?? null
    };
    if (seen.has(key(item))) throw fail(400, 'Duplicate fallback model.');
    seen.add(key(item));
    return item;
  });
}

export async function getRoutingPolicy(db = prisma) {
  const row = await db.aiRoutingPolicy.findUnique({ where: { id: 'workspace' } });
  if (!row) return emptyPolicy;
  const stored = unpackRoutingChain(row.chain);
  const chain = validateChain(stored.chain);
  const taskChains = resolveTaskChains(stored.taskChains, chain);
  return { chain, providerLimits: row.providerLimits, ...(Object.keys(taskChains).length ? { taskChains } : {}) };
}

const modelHealthWindowMs = 24 * 60 * 60 * 1000;

export function summarizeModelHealth(events = [], now = Date.now(), includeOlder = false) {
  const latest = new Map();
  const ordered = [...events].sort((a, b) => new Date(b.finishedAt || b.createdAt).getTime() - new Date(a.finishedAt || a.createdAt).getTime());

  for (const event of ordered) {
    if (!['diagnostic', 'assistant-chat'].includes(event.task) || !event.provider || !event.model || !['success', 'failed', 'skipped'].includes(event.status)) continue;
    const checkedAt = new Date(event.finishedAt || event.createdAt).getTime();
    if (!Number.isFinite(checkedAt) || checkedAt > now || (!includeOlder && now - checkedAt > modelHealthWindowMs)) continue;
    const id = key({ provider: event.provider, model: event.model });
    if (latest.has(id)) continue;

    const reason = typeof event.reason === 'string' ? event.reason : '';
    let status = 'untested';
    if (event.status === 'success') status = 'working';
    else if (/quota|rate.?limit|threshold reached/i.test(reason)) status = 'rate_limited';
    else if (/payment|credits|free model|free.only|confirmation missing|free.plan|free.account|free.tier/i.test(reason)) status = 'blocked';
    else if (event.status === 'failed') status = 'unavailable';

    latest.set(id, {
      provider: event.provider,
      model: event.model,
      status,
      detail: reason || (status === 'working' ? 'A recent response was received.' : 'No recent successful diagnostic.'),
      checkedAt: new Date(checkedAt).toISOString(),
      latencyMs: event.latencyMs ?? null,
      stale: now - checkedAt > modelHealthWindowMs
    });
  }

  return [...latest.values()].sort((a, b) => b.checkedAt.localeCompare(a.checkedAt));
}

export async function saveRoutingPolicy(body, db = prisma) {
  const chain = validateChain(body?.chain);
  const providerLimits = {};
  if (!body?.providerLimits || typeof body.providerLimits !== 'object' || Array.isArray(body.providerLimits)) throw fail(400, 'Invalid provider thresholds.');
  for (const [provider, value] of Object.entries(body.providerLimits)) {
    if (!allowed.has(provider) || !limit(value)) throw fail(400, 'Invalid provider threshold.');
    providerLimits[provider] = value;
  }
  // Old clients that only edit the pool keep compatible task overrides.
  const previous = body.taskChains === undefined ? (await getRoutingPolicy(db)).taskChains || {} : null;
  const taskInput = body.taskChains !== undefined ? body.taskChains : Object.fromEntries(Object.entries(previous || {}).map(([task, entries]) =>
    [task, entries.filter(entry => chain.some(item => key(item) === key(entry)))]).filter(([, entries]) => entries.length));
  const taskChains = resolveTaskChains(taskInput, chain);
  const data = { chain: packRoutingChain(chain, taskChains), providerLimits };
  await db.aiRoutingPolicy.upsert({ where: { id: 'workspace' }, create: { id: 'workspace', ...data }, update: data });
  return { chain, providerLimits, ...(Object.keys(taskChains).length ? { taskChains } : {}) };
}

export async function getAIUsage(db = prisma, includeDiagnostics = false) {
  const since = nowDay();
  const [policy, groups, recent, quotaSnapshots, diagnosticEvents] = await Promise.all([
    getRoutingPolicy(db),
    db.aiUsageEvent.groupBy({ by: ['provider', 'model', 'status'], where: { createdAt: { gte: since } },
      _sum: { inputTokens: true, outputTokens: true, totalTokens: true }, _count: { _all: true, totalTokens: true } }),
    db.aiUsageEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 40 }),
    db.aiUsageEvent.findMany({
      where: { createdAt: { gte: since }, quota: { not: Prisma.DbNull } },
      distinct: ['provider', 'model'], orderBy: { createdAt: 'desc' },
      select: { provider: true, model: true, quota: true }, take: 50
    }),
    db.aiUsageEvent.findMany({
      where: { task: { in: ['diagnostic', 'assistant-chat'] }, createdAt: { gte: new Date(Date.now() - modelHealthWindowMs) } },
      orderBy: { createdAt: 'desc' },
      select: { provider: true, model: true, task: true, status: true, reason: true, createdAt: true, finishedAt: true, latencyMs: true },
      take: 200
    })
  ]);
  const diagnostics = includeDiagnostics ? await db.aiUsageEvent.findMany({
    where: { task: 'diagnostic', status: { in: ['success', 'failed', 'skipped'] } },
    distinct: ['provider', 'model'], orderBy: { createdAt: 'desc' }, take: 500,
    select: { provider: true, model: true, task: true, status: true, reason: true, createdAt: true, finishedAt: true, latencyMs: true }
  }) : [];
  return { day: since.toISOString().slice(0, 10), policy, groups: groups.map(row => ({
    provider: row.provider, model: row.model, status: row.status,
    ...row._sum, attempts: row._count._all, reported: row._count.totalTokens
  })), recent, quotaSnapshots, modelHealth: summarizeModelHealth(diagnosticEvents), ...(includeDiagnostics ? { modelDiagnostics: summarizeModelHealth(diagnostics, Date.now(), true) } : {}) };
}

async function exhausted(db, entry, policy) {
  const providerLimit = policy.providerLimits[entry.provider];
  const selectedModel = policy.chain.find(item => key(item) === key(entry));
  const modelLimit = selectedModel?.dailyTokenLimit;
  for (const [threshold, model] of [[providerLimit, undefined], [modelLimit, entry.model]]) {
    if (!threshold) continue;
    const result = await db.aiUsageEvent.aggregate({
      where: { provider: entry.provider, ...(model ? { model } : {}), createdAt: { gte: nowDay() } },
      _sum: { totalTokens: true }
    });
    if ((result._sum.totalTokens || 0) >= threshold) return 'MomentGrid tracked daily token threshold reached.';
  }
  if (selectedModel?.dailyRequestLimit) {
    const attempts = await db.aiUsageEvent.count({
      where: { provider: entry.provider, model: entry.model, createdAt: { gte: nowDay() }, status: { not: 'skipped' } }
    });
    if (attempts >= selectedModel.dailyRequestLimit) return 'MomentGrid tracked daily model request threshold reached.';
  }
  return '';
}

// One bounded pass. Every candidate must still pass the original live free-only adapter checks.
// No prompts, responses, keys or raw upstream errors are stored in the usage ledger.
export async function runTextTask({ chain, task, prompt, maxTokens = 768, runId = randomUUID(),
  db = prisma, ai = createAIService(), onAttempt = async () => {}, validate = output => output, images = null }) {
  const candidates = validateChain(chain);
  if (!candidates.length) throw fail(400, 'Configure at least one free model in AI Models → Usage & fallback.');
  const policy = await getRoutingPolicy(db);
  const history = [];
  let lastStatus = 429;
  let lastReason = 'Tracked daily token threshold reached.';
  async function record(event) {
    history.push(event);
    await onAttempt(history.map(item => ({ ...item })));
  }
  for (const entry of candidates) {
    const { provider, model } = entry;
    const reason = await exhausted(db, entry, policy);
    const event = await db.aiUsageEvent.create({ data: { runId, task, provider, model,
      status: reason ? 'skipped' : 'running', reason: reason || null, ...(reason ? { finishedAt: new Date() } : {}) } });
    const display = { provider, model, status: event.status, reason: event.reason, checkedAt: event.finishedAt || event.createdAt };
    await record(display);
    if (reason) continue;
    let response;
    let value;
    let error;
    const startedAt = Date.now();
    try {
      response = images === null
        ? await ai.generateTextDetailed(provider, model, prompt, maxTokens)
        : await ai.generateVisionDetailed(provider, model, prompt, images, maxTokens);
      try { value = validate(response.output); }
      catch { throw fail(502, 'Model returned an unusable response.'); }
    } catch (caught) { error = caught; }
    const usage = response?.usage || error?.usage || {};
    const quota = response?.quota || error?.quota;
    const status = error ? 'failed' : 'success';
    // Adapter errors are already sanitized; never persist arbitrary errors.
    const message = error ? (error.safeMessage === true ? error.message.slice(0, 240) :
      error.status === 429 ? 'Provider quota or rate limit reached.' :
      error.status === 402 ? 'Provider requires payment or credits.' :
      error.status === 409 ? 'Free model unavailable or confirmation missing.' :
      error.status === 400 ? 'Invalid AI request.' : 'Model unavailable or returned an unusable response.') : null;
    const finishedAt = new Date();
    const latencyMs = Math.max(0, finishedAt.getTime() - startedAt);
    await db.aiUsageEvent.update({ where: { id: event.id }, data: { status, reason: message, latencyMs, finishedAt, ...usage, ...(quota ? { quota } : {}) } });
    Object.assign(display, { status, reason: message, latencyMs, checkedAt: finishedAt });
    await onAttempt(history.map(item => ({ ...item })));
    if (!error) return { provider, model, output: value, history, runId };
    lastStatus = error.status || 503; lastReason = message;
    if (!retryable.has(error.status)) throw fail(lastStatus, message);
  }
  if (candidates.length === 1) throw fail(lastStatus, lastReason);
  throw fail(503, 'All approved free models were unavailable or reached their quota. No paid model was called.');
}
