import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import prisma from '../config/prisma.js';
import { aiProviders, createAIService } from './ai.js';

const allowed = new Set(aiProviders({}).filter(p => p.id !== 'openai').map(p => p.id));
const emptyPolicy = { chain: [], providerLimits: {} };
const retryable = new Set([402, 409, 429, 502, 503, 504]);
const nowDay = () => new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z');
const key = entry => JSON.stringify([entry.provider, entry.model]);
const fail = (status, message) => Object.assign(new Error(message), { status });
const limit = value => Number.isInteger(value) && value > 0 && value <= 100000000;

export function validateChain(entries) {
  if (!Array.isArray(entries) || entries.length > 5) throw fail(400, 'Choose up to five free text models.');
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
  return row ? { chain: validateChain(row.chain), providerLimits: row.providerLimits } : emptyPolicy;
}

export async function saveRoutingPolicy(body, db = prisma) {
  const chain = validateChain(body?.chain);
  const providerLimits = {};
  if (!body?.providerLimits || typeof body.providerLimits !== 'object' || Array.isArray(body.providerLimits)) throw fail(400, 'Invalid provider thresholds.');
  for (const [provider, value] of Object.entries(body.providerLimits)) {
    if (!allowed.has(provider) || !limit(value)) throw fail(400, 'Invalid provider threshold.');
    providerLimits[provider] = value;
  }
  const data = { chain, providerLimits };
  await db.aiRoutingPolicy.upsert({ where: { id: 'workspace' }, create: { id: 'workspace', ...data }, update: data });
  return data;
}

export async function getAIUsage(db = prisma) {
  const since = nowDay();
  const [policy, groups, recent, quotaSnapshots] = await Promise.all([
    getRoutingPolicy(db),
    db.aiUsageEvent.groupBy({ by: ['provider', 'model', 'status'], where: { createdAt: { gte: since } },
      _sum: { inputTokens: true, outputTokens: true, totalTokens: true }, _count: { _all: true, totalTokens: true } }),
    db.aiUsageEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 40 }),
    db.aiUsageEvent.findMany({
      where: { createdAt: { gte: since }, quota: { not: Prisma.DbNull } },
      distinct: ['provider', 'model'], orderBy: { createdAt: 'desc' },
      select: { provider: true, model: true, quota: true }, take: 50
    })
  ]);
  return { day: since.toISOString().slice(0, 10), policy, groups: groups.map(row => ({
    provider: row.provider, model: row.model, status: row.status,
    ...row._sum, attempts: row._count._all, reported: row._count.totalTokens
  })), recent, quotaSnapshots };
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
  db = prisma, ai = createAIService(), onAttempt = async () => {}, validate = output => output }) {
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
      status: reason ? 'skipped' : 'running', reason: reason || null } });
    const display = { provider, model, status: event.status, reason: event.reason };
    await record(display);
    if (reason) continue;
    let response;
    let value;
    let error;
    try {
      response = await ai.generateTextDetailed(provider, model, prompt, maxTokens);
      try { value = validate(response.output); }
      catch { throw fail(502, 'Model returned an unusable response.'); }
    } catch (caught) { error = caught; }
    const usage = response?.usage || error?.usage || {};
    const quota = response?.quota || error?.quota;
    const status = error ? 'failed' : 'success';
    // Adapter errors are already sanitized; never persist arbitrary errors.
    const message = error ? (error.status === 429 ? 'Provider quota or rate limit reached.' :
      error.status === 402 ? 'Provider requires payment or credits.' :
      error.status === 409 ? 'Free model unavailable or confirmation missing.' :
      error.status === 400 ? 'Invalid AI request.' : 'Model unavailable, timed out or returned an unusable response.') : null;
    await db.aiUsageEvent.update({ where: { id: event.id }, data: { status, reason: message, ...usage, ...(quota ? { quota } : {}) } });
    Object.assign(display, { status, reason: message });
    await onAttempt(history.map(item => ({ ...item })));
    if (!error) return { provider, model, output: value, history, runId };
    lastStatus = error.status || 503; lastReason = message;
    if (!retryable.has(error.status)) throw fail(lastStatus, message);
  }
  if (candidates.length === 1) throw fail(lastStatus, lastReason);
  throw fail(503, 'All approved free models were unavailable or reached their quota. No paid model was called.');
}
