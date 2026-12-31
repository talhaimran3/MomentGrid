import 'dotenv/config';
import { Prisma } from '@prisma/client';
import prisma from '../src/config/prisma.js';
import { getAIUsage, getRoutingPolicy } from '../src/services/ai-routing.js';
import { resolveAIEnvironment } from '../src/services/ai-configuration.js';
import { aiProviders } from '../src/services/ai.js';

let failed = false;

async function check(label, fn) {
  try {
    const result = await fn();
    console.log('PASS', label, result ?? '');
  } catch (error) {
    failed = true;
    // Never print Prisma invocation arguments, connection strings or provider keys.
    console.log('FAIL', label, error.code || error.name || 'UnknownError');
    if (error.name === 'PrismaClientValidationError') {
      console.log('  Regenerate Prisma and restart. If this persists, the query needs review.');
    }
  }
}

try {
  await check('Generated Prisma fields', () => {
    const expected = { ResearchRun: ['mode', 'referenceIds'], ResearchRecord: ['observations'] };
    for (const [model, fields] of Object.entries(expected)) {
      const available = Prisma.dmmf.datamodel.models.find(item => item.name === model)?.fields || [];
      const missing = fields.filter(name => !available.some(field => field.name === name));
      if (missing.length) {
        console.log('  Missing fields:', model, missing.join(', '));
        throw Object.assign(new Error('Generated client out of date'), { code: 'STALE_PRISMA_CLIENT' });
      }
    }
    return 'current';
  });
  await check('Provider configuration', async () => {
    const providers = aiProviders(await resolveAIEnvironment(process.env, prisma));
    return providers.length + ' providers';
  });
  await check('AI routing', async () => {
    const policy = await getRoutingPolicy(prisma);
    return policy.chain.length + ' models';
  });
  await check('AI usage', async () => {
    await getAIUsage(prisma);
    return 'readable';
  });
  await check('Research library', async () => {
    const first = await prisma.researchRecord.findFirst({ select: { owner: true } });
    const rows = await prisma.researchRecord.findMany({ where: { owner: first?.owner || '', shortlisted: true }, orderBy: { updatedAt: 'desc' } });
    return rows.length + ' shortlisted';
  });
  await check('Discovery metadata query', async () => {
    await prisma.researchRecord.findMany({ where: { video: { path: ['platform'], equals: 'youtube' } }, select: { videoId: true }, take: 1 });
    return 'readable';
  });
  await check('Research history with new fields', async () => {
    const rows = await prisma.researchRun.findMany({ select: { id: true, mode: true, referenceIds: true }, orderBy: { createdAt: 'desc' }, take: 15 });
    if (rows.length) await prisma.aiUsageEvent.findMany({ where: { runId: rows[0].id }, take: 1 });
    return rows.length + ' runs';
  });
  await check('Shortlist analysis lookup', async () => {
    const record = await prisma.researchRecord.findFirst({ where: { shortlisted: true }, select: { owner: true, videoId: true } });
    if (!record) return 'no shortlisted records';
    await prisma.researchRecord.findMany({ where: { owner: record.owner, shortlisted: true, videoId: { in: [record.videoId] } }, select: { videoId: true, observations: true } });
    await prisma.researchRun.findMany({ where: { owner: record.owner, mode: 'shortlist', referenceIds: { has: record.videoId } }, take: 1 });
    return 'readable';
  });
} finally {
  await prisma.$disconnect();
  if (failed) process.exitCode = 1;
}
