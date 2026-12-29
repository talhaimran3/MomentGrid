import { resolveAIEnvironment } from './ai-configuration.js';
import { aiProviders } from './ai.js';
import { redisConnectionOptions } from '../config/redis.js';
import { heartbeatKey, HEARTBEAT_TTL_SECONDS, renderCheckKey, analysisCheckKey } from '../queues/media.constants.js';

const labels = {
  connected: 'Connected',
  configured: 'Configured, unverified',
  'not-configured': 'Not configured',
  'check-failed': 'Check failed',
  planned: 'Not implemented',
  included: 'Stack component',
  reference: 'Reference'
};

function service(id, name, category, status, detail, settings = []) {
  return { id, name, category, status, label: labels[status], detail, settings };
}

function configured(env, keys) {
  return keys.every(key => typeof env[key] === 'string' && env[key].trim() !== '');
}

function configService(env, id, name, category, keys, detail) {
  const ready = configured(env, keys);
  return service(
    id,
    name,
    category,
    ready ? 'configured' : 'not-configured',
    ready ? detail : 'Required server configuration is missing.',
    keys
  );
}

async function checkPostgres() {
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  try {
    await prisma.$queryRaw`SELECT 1`;
  } finally {
    await prisma.$disconnect();
  }
}

async function checkRedis(env) {
  const { default: Redis } = await import('ioredis');
  const redis = new Redis({
    ...redisConnectionOptions(env.REDIS_URL),
    lazyConnect: true,
    connectTimeout: 4000,
    commandTimeout: 4000,
    retryStrategy: () => null,
    maxRetriesPerRequest: 0
  });
  redis.on('error', () => {});
  try {
    await redis.connect();
    if ((await redis.ping()) !== 'PONG') throw new Error('Unexpected Redis response');
    try {
      const [heartbeat, renderCheck, scene, transcription, duplicate] = await redis.mget(
        heartbeatKey(), renderCheckKey(), analysisCheckKey('scene'),
        analysisCheckKey('transcription'), analysisCheckKey('duplicate')
      );
      function parse(raw) {
        try { return JSON.parse(raw); } catch { return null; }
      }
      return { heartbeat: Boolean(heartbeat), render: parse(renderCheck), analysis: {
        scene: parse(scene), transcription: parse(transcription), duplicate: parse(duplicate)
      } };
    } catch {
      return {};
    }
  } finally {
    redis.disconnect();
  }
}

async function checkR2(env) {
  const { S3Client, HeadBucketCommand } = await import('@aws-sdk/client-s3');
  if (new URL(env.R2_ENDPOINT).protocol !== 'https:') {
    throw new Error('Invalid storage URL');
  }

  const client = new S3Client({
    region: 'auto',
    endpoint: env.R2_ENDPOINT,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY
    },
    maxAttempts: 1
  });

  try {
    await client.send(new HeadBucketCommand({ Bucket: env.R2_BUCKET }), {
      abortSignal: AbortSignal.timeout(5000)
    });
  } finally {
    client.destroy();
  }
}

async function checkYouTube(env) {
  const { google } = await import('googleapis');
  const youtube = google.youtube({ version: 'v3', auth: env.YOUTUBE_API_KEY });
  await youtube.videos.list({
    part: ['id'],
    chart: 'mostPopular',
    regionCode: 'US',
    maxResults: 1
  });
}

async function boundedCheck(check) {
  let timer;
  try {
    await Promise.race([
      Promise.resolve().then(check),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Connection check timed out')), 5000);
      })
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function liveService(
  env,
  id,
  name,
  keys,
  check,
  success,
  failure,
  category = 'Infrastructure'
) {
  if (!configured(env, keys)) {
    return service(id, name, category, 'not-configured', 'Required server configuration is missing.', keys);
  }

  try {
    await boundedCheck(() => check(env));
    return service(id, name, category, 'connected', success, keys);
  } catch {
    return service(id, name, category, 'check-failed', failure, keys);
  }
}

export async function getConnections(
  env = process.env,
  checks = {
    postgres: checkPostgres,
    redis: checkRedis,
    r2: checkR2,
    youtube: checkYouTube
  }
) {
  let workerCheck;
  let aiStatus;
  try { aiStatus = aiProviders(await resolveAIEnvironment(env)); }
  catch { aiStatus = aiProviders({}).map(provider => ({ ...provider, detail: 'AI configuration storage is unavailable.', unknown: true })); }
  const infrastructure = await Promise.all([
    liveService(
      env,
      'neon',
      'Neon PostgreSQL',
      ['DATABASE_URL'],
      checks.postgres,
      'Database query succeeded. Schema and migrations are not verified.',
      'Database probe failed or timed out. Check Prisma setup, credentials and network.'
    ),
    liveService(
      env,
      'redis',
      'Upstash / Managed Redis',
      ['REDIS_URL'],
      async () => { workerCheck = await checks.redis(env); },
      'Redis TCP/TLS PING succeeded. See the worker card for heartbeat status.',
      'Redis probe failed or timed out. Check REDIS_URL, TLS and network.'
    ),
    liveService(
      env,
      'r2',
      'Cloudflare R2',
      ['R2_ENDPOINT', 'R2_BUCKET', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY'],
      checks.r2,
      'Private bucket probe succeeded. Upload and download permissions are not verified.',
      'Bucket probe failed or timed out. Check bucket, endpoint and token permissions.'
    )
  ]);

  const research = await liveService(
    env,
    'youtube',
    'YouTube Data API',
    ['YOUTUBE_API_KEY'],
    checks.youtube,
    'Public YouTube Data API request succeeded. This does not verify owner OAuth or upload access.',
    'YouTube API probe failed or timed out. Check key restrictions, API enablement and quota.',
    'Research & publishing'
  );

  const database = { ...infrastructure[0], category: 'Database' };
  const redis = { ...infrastructure[1], category: 'Queues' };
  const storage = { ...infrastructure[2], category: 'Storage' };
  const recentHeartbeat = workerCheck?.heartbeat;
  let worker = service('worker', 'Cloud media worker', 'Automation', 'configured', 'Worker heartbeat could not be verified.');
  if (redis.status === 'not-configured') {
    worker = service('worker', 'Cloud media worker', 'Automation', 'not-configured', 'REDIS_URL is required.');
  } else if (redis.status === 'check-failed') {
    worker = service('worker', 'Cloud media worker', 'Automation', 'check-failed', 'Redis probe failed; worker heartbeat unavailable.');
  } else if (recentHeartbeat === true) {
    worker = service('worker', 'Cloud media worker', 'Automation', 'connected', `Recent worker heartbeat (expires within ${HEARTBEAT_TTL_SECONDS} seconds). Studio and publishing jobs require their own successful execution.`);
  } else if (recentHeartbeat === false) {
    worker = service('worker', 'Cloud media worker', 'Automation', 'configured', 'No recent heartbeat. Start the worker manually if needed.');
  }

  let ffmpeg = service('ffmpeg', 'FFmpeg', 'Media processing', 'configured', 'Render diagnostic implemented. Run npm run queue:render-test with the worker running.');
  const render = workerCheck?.render;
  if (redis.status === 'check-failed') {
    ffmpeg = service('ffmpeg', 'FFmpeg', 'Media processing', 'check-failed', 'Redis probe failed; render result unavailable.');
  } else if (redis.status === 'connected' && typeof render?.ok === 'boolean' &&
      typeof render.checkedAt === 'string' && Number.isFinite(Date.parse(render.checkedAt))) {
    const checkedAt = new Date(render.checkedAt).toISOString();
    if (render.ok) {
      const status = recentHeartbeat ? 'connected' : 'configured';
      ffmpeg = service('ffmpeg', 'FFmpeg', 'Media processing', status, `Last synthetic H.264 render and FFprobe check passed at ${checkedAt}.${recentHeartbeat ? ' Recent worker heartbeat received.' : ' No recent worker heartbeat.'} User-media rendering is not verified.`);
    } else {
      ffmpeg = service('ffmpeg', 'FFmpeg', 'Media processing', 'check-failed', `Last render diagnostic failed at ${checkedAt}. Check FFmpeg, FFprobe and worker scratch storage.`);
    }
  }

  function analysisService(id, name, kind, command) {
    const result = workerCheck?.analysis?.[kind];
    if (redis.status === 'check-failed') {
      return service(id, name, 'Media processing', 'check-failed', 'Redis probe failed; diagnostic result unavailable.');
    }
    if (redis.status === 'connected' && typeof result?.ok === 'boolean' &&
        typeof result.checkedAt === 'string' && Number.isFinite(Date.parse(result.checkedAt))) {
      const checkedAt = new Date(result.checkedAt).toISOString();
      const status = result.ok ? (recentHeartbeat ? 'connected' : 'configured') : 'check-failed';
      return service(id, name, 'Media processing', status,
        `Last synthetic diagnostic ${result.ok ? 'passed' : 'failed'} at ${checkedAt}. ${recentHeartbeat ? 'Recent worker heartbeat received.' : 'No recent worker heartbeat.'} User-media processing is not verified.`);
    }
    return service(id, name, 'Media processing', 'configured', `Processor implemented; run npm run ${command} with the worker running.`);
  }

  return {
    checkedAt: new Date().toISOString(),
    services: [
      service('backend', 'Web service API', 'Application stack', 'connected', 'The MomentGrid status endpoint responded.'),
      service('node', 'Node.js', 'Application stack', 'included', `Backend runtime: ${process.version}.`),
      service('express', 'Express', 'Application stack', 'included', 'Backend REST framework used by the API.'),
      service('react', 'React', 'Application stack', 'included', 'Frontend dependency declared in package.json. Browser runtime is not checked.'),
      service('vite', 'Vite', 'Application stack', 'included', 'Frontend build and development tool declared in package.json.'),

      database,
      service('prisma', 'Prisma ORM', 'Database', 'included', 'Used for PostgreSQL access. The database card shows the live query result.'),

      redis,
      service('bullmq', 'BullMQ', 'Queues', 'included', 'Queue producer and diagnostic job consumer are implemented. See the worker card for heartbeat status.'),
      service('ioredis', 'ioredis', 'Queues', 'included', 'Used for the Redis probe and queue connections. See Redis for the live result.'),

      storage,
      service('aws-sdk', 'AWS SDK v3', 'Storage', 'included', 'S3 client used for the R2 bucket probe and signed URL integration.'),

      ffmpeg,
      analysisService('scenedetect', 'PySceneDetect', 'scene', 'queue:scene-test'),
      analysisService('whisper', 'Faster-Whisper', 'transcription', 'queue:transcription-test'),
      analysisService('opencv', 'OpenCV / perceptual hashing', 'duplicate', 'queue:duplicate-test'),

      ...aiStatus.map(provider => service(provider.id, provider.name, 'AI providers',
        provider.unknown ? 'unknown' : provider.ready ? 'configured' : provider.id === 'openai' ? 'reference' : 'not-configured',
        provider.detail + ' Manage models under AI Models.', provider.settings)),

      { ...research, category: 'Research' },
      service(
        'vidiq', 'vidIQ', 'Research',
        env.VIDIQ_ENABLED === 'true' ? 'configured' : 'not-configured',
        env.VIDIQ_ENABLED === 'true' ? 'Optional provider enabled; integration is unverified.' : 'Optional provider is disabled.',
        ['VIDIQ_ENABLED']
      ),

      configService(env, 'youtube-publishing', 'YouTube publishing', 'Publishing', ['DATABASE_URL', 'REDIS_URL', 'R2_ENDPOINT', 'R2_BUCKET', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI', 'YOUTUBE_TOKEN_ENCRYPTION_KEY'], 'Publishing drafts, approval, uploads and receipts are implemented. Verify the saved channel and worker in Publishing; upload access is not automatically tested.'),
      service('instagram', 'Instagram publishing', 'Publishing', 'planned', 'Not implemented.'),
      service('tiktok', 'TikTok publishing', 'Publishing', 'planned', 'Not implemented.'),

      configService(env, 'oauth', 'Google OAuth', 'Authentication',
        ['DATABASE_URL', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI', 'YOUTUBE_TOKEN_ENCRYPTION_KEY'],
        'OAuth configuration is present. The YouTube panel shows the saved channel connection.'),
      configService(env, 'jwt', 'JWT sessions', 'Authentication', ['JWT_SECRET'], 'Session signing is configured. Protected routes require an authorized session.'),

      service('scheduler', 'Node-cron', 'Automation', 'planned', 'Dependency is declared. Scheduled work and coordination are not verified.'),
      worker,

      service('netlify', 'Netlify', 'Hosting', 'planned', 'Proposed frontend hosting. Deployment status is not checked.'),
      service('render', 'Render', 'Hosting', 'planned', 'Proposed backend hosting. Deployment status is not checked.'),

      configService(env, 'github-workspace', 'GitHub Workspace', 'Development', ['GITHUB_APP_CLIENT_ID', 'GITHUB_APP_CLIENT_SECRET', 'GITHUB_APP_SLUG'], 'GitHub App configuration is present. Sign into GitHub independently in GitHub Workspace to manage authorized repositories.'),
      service('github', 'GitHub', 'Development', 'reference', 'Source code repository. Account and deployment status are not checked.'),
      service('codespaces', 'GitHub Codespaces', 'Development', 'reference', 'Cloud development environment. Usage is not checked.')
    ]
  };
}
