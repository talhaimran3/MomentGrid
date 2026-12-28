import { redisConnectionOptions } from "../config/redis.js";

const labels = {
  connected: "Connected",
  configured: "Configured, unverified",
  "not-configured": "Not configured",
  "check-failed": "Check failed",
  planned: "Not implemented",
};

function service(id, name, category, status, detail, settings = []) {
  return {
    id,
    name,
    category,
    status,
    label: labels[status],
    detail,
    settings,
  };
}

function configured(env, keys) {
  return keys.every(
    (key) => typeof env[key] === "string" && env[key].trim() !== "",
  );
}

function configService(env, id, name, category, keys, detail) {
  const ready = configured(env, keys);
  return service(
    id,
    name,
    category,
    ready ? "configured" : "not-configured",
    ready ? detail : "Required server configuration is missing.",
    keys,
  );
}

async function checkPostgres() {
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  try {
    await prisma.$queryRaw`SELECT 1`;
  } finally {
    await prisma.$disconnect();
  }
}

async function checkRedis(env) {
  const { default: Redis } = await import("ioredis");
  const redis = new Redis({
    ...redisConnectionOptions(env.REDIS_URL),
    lazyConnect: true,
    connectTimeout: 4000,
    commandTimeout: 4000,
    retryStrategy: () => null,
    maxRetriesPerRequest: 0,
  });
  redis.on("error", () => {});
  try {
    await redis.connect();
    if ((await redis.ping()) !== "PONG")
      throw new Error("Unexpected Redis response");
  } finally {
    redis.disconnect();
  }
}

async function checkR2(env) {
  const { S3Client, HeadBucketCommand } = await import("@aws-sdk/client-s3");
  if (new URL(env.R2_ENDPOINT).protocol !== "https:")
    throw new Error("Invalid storage URL");
  const client = new S3Client({
    region: "auto",
    endpoint: env.R2_ENDPOINT,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    },
    maxAttempts: 1,
  });
  try {
    await client.send(new HeadBucketCommand({ Bucket: env.R2_BUCKET }), {
      abortSignal: AbortSignal.timeout(5000),
    });
  } finally {
    client.destroy();
  }
}

async function checkYouTube(env) {
  const { google } = await import('googleapis');
  const youtube = google.youtube({
    version: 'v3',
    auth: env.YOUTUBE_API_KEY
  });

  // Public metadata only. This one videos.list request costs 1 quota unit.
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
        timer = setTimeout(
          () => reject(new Error("Connection check timed out")),
          5000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function liveService(env, id, name, keys, check, success, failure, category = 'Infrastructure') {
  if (!configured(env, keys)) {
<<<<<<< HEAD
    return service(id, name, category, 'not-configured', 'Required server configuration is missing.', keys);
  }
  try {
    await boundedCheck(() => check(env));
    return service(id, name, category, 'connected', success, keys);
  } catch {
    // Never expose raw provider errors, connection strings or credentials.
    return service(id, name, category, 'check-failed', failure, keys);
  }
}

export async function getConnections(env = process.env, checks = {
  postgres: checkPostgres, redis: checkRedis, r2: checkR2, youtube: checkYouTube
}) {
=======
    return service(
      id,
      name,
      "Infrastructure",
      "not-configured",
      "Required server configuration is missing.",
      keys,
    );
  }
  try {
    await boundedCheck(() => check(env));
    return service(id, name, "Infrastructure", "connected", success, keys);
  } catch {
    // Never expose raw provider errors, connection strings or credentials.
    return service(id, name, "Infrastructure", "check-failed", failure, keys);
  }
}

export async function getConnections(
  env = process.env,
  checks = {
    postgres: checkPostgres,
    redis: checkRedis,
    r2: checkR2,
  },
) {
>>>>>>> df4965f (did few edits)
  const infrastructure = await Promise.all([
    liveService(
      env,
      "neon",
      "Neon PostgreSQL",
      ["DATABASE_URL"],
      checks.postgres,
      "Database query succeeded. Schema and migrations are not verified.",
      "Database probe failed or timed out. Check Prisma setup, credentials and network.",
    ),
    liveService(
      env,
      "redis",
      "Upstash / Managed Redis",
      ["REDIS_URL"],
      checks.redis,
      "Redis TCP/TLS PING succeeded. BullMQ worker availability is not verified.",
      "Redis probe failed or timed out. Check REDIS_URL, TLS and network.",
    ),
    liveService(
      env,
      "r2",
      "Cloudflare R2",
      ["R2_ENDPOINT", "R2_BUCKET", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"],
      checks.r2,
      "Private bucket probe succeeded. Upload and download permissions are not verified.",
      "Bucket probe failed or timed out. Check bucket, endpoint and token permissions.",
    ),
  ]);

  const research = await liveService(env, 'youtube', 'YouTube Data API', ['YOUTUBE_API_KEY'], checks.youtube,
    'Public YouTube Data API request succeeded. API key is accepted; OAuth account access is not verified.',
    'YouTube API probe failed or timed out. Check key restrictions, API enablement and quota.',
    'Research & publishing');

  return {
    checkedAt: new Date().toISOString(),
    services: [
      service(
        "backend",
        "Web service API",
        "Infrastructure",
        "connected",
        "The MomentGrid status endpoint responded.",
      ),
      ...infrastructure,
<<<<<<< HEAD
      research,
      service('vidiq', 'vidIQ', 'Research & publishing', env.VIDIQ_ENABLED === 'true' ? 'configured' : 'not-configured',
        env.VIDIQ_ENABLED === 'true' ? 'Optional provider enabled; server-side integration not verified.' : 'Optional provider is disabled.', ['VIDIQ_ENABLED']),
      service('publishing', 'Platform publishing', 'Research & publishing', 'planned', 'Authorized platform accounts and publishing workflow are not implemented.'),
      configService(env, 'gemini', 'Google Gemini', 'AI providers', ['GEMINI_API_KEY'], 'API key is set. No model request was made.'),
      configService(env, 'openai', 'OpenAI', 'AI providers', ['OPENAI_API_KEY'], 'API key is set. No model request was made.'),
      configService(env, 'ollama', 'Ollama (optional)', 'AI providers', ['OLLAMA_BASE_URL'], 'Endpoint is set. No model request was made.'),
      configService(env, 'oauth', 'Google OAuth', 'Authentication', ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI'], 'OAuth settings exist. No user or YouTube account authorization is verified.'),
      configService(env, 'jwt', 'JWT authentication', 'Authentication', ['JWT_SECRET'], 'Signing secret is set. Login and access control are not implemented.'),
      service('worker', 'Cloud media worker', 'Processing & automation', 'planned', 'Worker heartbeat and queue consumer are not implemented.'),
      service('ffmpeg', 'FFmpeg / scene detection', 'Processing & automation', 'planned', 'Runtime capabilities must be checked on the cloud worker.'),
      service('whisper', 'Faster-Whisper', 'Processing & automation', 'planned', 'Transcription worker has not been implemented.'),
      service('scheduler', 'Node-cron scheduler', 'Processing & automation', 'planned', 'Scheduled work and worker coordination are not implemented.')
    ]
=======
      configService(
        env,
        "youtube",
        "YouTube Data API",
        "Research & publishing",
        ["YOUTUBE_API_KEY"],
        "API key is set. No quota-consuming research request was made.",
      ),
      service(
        "vidiq",
        "vidIQ",
        "Research & publishing",
        env.VIDIQ_ENABLED === "true" ? "configured" : "not-configured",
        env.VIDIQ_ENABLED === "true"
          ? "Optional provider enabled; server-side integration not verified."
          : "Optional provider is disabled.",
        ["VIDIQ_ENABLED"],
      ),
      service(
        "publishing",
        "Platform publishing",
        "Research & publishing",
        "planned",
        "Authorized platform accounts and publishing workflow are not implemented.",
      ),
      configService(
        env,
        "gemini",
        "Google Gemini",
        "AI providers",
        ["GEMINI_API_KEY"],
        "API key is set. No model request was made.",
      ),
      configService(
        env,
        "openai",
        "OpenAI",
        "AI providers",
        ["OPENAI_API_KEY"],
        "API key is set. No model request was made.",
      ),
      configService(
        env,
        "ollama",
        "Ollama (optional)",
        "AI providers",
        ["OLLAMA_BASE_URL"],
        "Endpoint is set. No model request was made.",
      ),
      configService(
        env,
        "oauth",
        "Google OAuth",
        "Authentication",
        ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REDIRECT_URI"],
        "OAuth settings exist. No user or YouTube account authorization is verified.",
      ),
      configService(
        env,
        "jwt",
        "JWT authentication",
        "Authentication",
        ["JWT_SECRET"],
        "Signing secret is set. Login and access control are not implemented.",
      ),
      service(
        "worker",
        "Cloud media worker",
        "Processing & automation",
        "planned",
        "Worker heartbeat and queue consumer are not implemented.",
      ),
      service(
        "ffmpeg",
        "FFmpeg / scene detection",
        "Processing & automation",
        "planned",
        "Runtime capabilities must be checked on the cloud worker.",
      ),
      service(
        "whisper",
        "Faster-Whisper",
        "Processing & automation",
        "planned",
        "Transcription worker has not been implemented.",
      ),
      service(
        "scheduler",
        "Node-cron scheduler",
        "Processing & automation",
        "planned",
        "Scheduled work and worker coordination are not implemented.",
      ),
    ],
>>>>>>> df4965f (did few edits)
  };
}
